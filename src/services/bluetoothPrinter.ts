import type { CatPrinterState, Invoice, KitchenOrder, PrinterDriver, RestaurantSettings } from '../types/dineflow';

// Standard opuu/cat-printer BLE GATT constants
const CAT_ADV_SRV = 0xaf30;
const CAT_PRINT_SRV = 0xae30;
const CAT_PRINT_TX_CHAR = 0xae01;
const CAT_PRINT_RX_CHAR = 0xae02;
const CAT_CANVAS_WIDTH = 384;

const CAT_CMD = {
  Retract: 0xa0,
  Feed: 0xa1,
  Bitmap: 0xa2,
  GetDeviceState: 0xa3,
  SetDpi: 0xa4,
  Lattice: 0xa6,
  Energy: 0xaf,
  Speed: 0xbd,
  ApplyEnergy: 0xbe,
} as const;

const ESCPOS_BLE_SERVICES = [
  '000018f0-0000-1000-8000-00805f9b34fb',
  'e7810a71-73ae-499d-8c15-faa9aef0c3f2',
  '49535343-fe7d-4ae5-8fa9-9fafd205e455',
  '0000ffe0-0000-1000-8000-00805f9b34fb',
  '0000ffe5-0000-1000-8000-00805f9b34fb',
  '0000fff0-0000-1000-8000-00805f9b34fb',
  '0000ff00-0000-1000-8000-00805f9b34fb',
  '6e400001-b5a3-f393-e0a9-e50e24dcca9e',
];

function catCrc8(data: Uint8Array): number {
  let crc = 0;
  for (let i = 0; i < data.length; i++) {
    crc ^= data[i];
    for (let b = 0; b < 8; b++) {
      crc = crc & 0x80 ? (crc << 1) ^ 0x07 : crc << 1;
    }
    crc &= 0xff;
  }
  return crc;
}

function makeCatCommand(cmd: number, payload: Uint8Array | number[], type = 0): Uint8Array {
  const p = payload instanceof Uint8Array ? payload : new Uint8Array(payload);
  const packet = new Uint8Array(6 + p.length + 2);
  packet[0] = 0x51;
  packet[1] = 0x78;
  packet[2] = cmd & 0xff;
  packet[3] = type & 0xff;
  packet[4] = p.length & 0xff;
  packet[5] = (p.length >> 8) & 0xff;
  packet.set(p, 6);
  packet[6 + p.length] = catCrc8(p);
  packet[7 + p.length] = 0xff;
  return packet;
}

function rgbaToCatBits(rgba: Uint32Array, threshold = 165): Uint8Array {
  const bytes = new Uint8Array(Math.ceil(rgba.length / 8));
  for (let i = 0; i < rgba.length; i++) {
    const byteIndex = Math.floor(i / 8);
    const bitPosition = i % 8; // LSB-first matching opuu/cat-printer
    const pixel = rgba[i];
    const r = pixel & 0xff;
    const g = (pixel >> 8) & 0xff;
    const b = (pixel >> 16) & 0xff;
    const brightness = (r + g + b) / 3;
    if (brightness < threshold) {
      bytes[byteIndex] |= 1 << bitPosition;
    }
  }
  return bytes;
}

export interface PrinterStatusSnapshot {
  connected: boolean;
  driver: PrinterDriver;
  deviceName: string;
  isPrinting: boolean;
  catState: CatPrinterState;
  lastPreviewDataUrl: string | null;
}

// Type-safe access to experimental browser APIs
interface NavWithHardware extends Navigator {
  bluetooth?: {
    requestDevice: (opts: unknown) => Promise<BleDevice>;
  };
  serial?: {
    requestPort: () => Promise<SerialPortLike>;
  };
}

interface BleDevice {
  id: string;
  name?: string;
  gatt?: {
    connected: boolean;
    connect: () => Promise<BleGattServer>;
    disconnect: () => void;
  };
  addEventListener: (ev: string, fn: () => void) => void;
}

interface BleGattServer {
  connected: boolean;
  getPrimaryService: (uuid: string | number) => Promise<BleGattService>;
  disconnect: () => void;
}

interface BleGattService {
  getCharacteristic: (uuid: string | number) => Promise<BleGattChar>;
  getCharacteristics: () => Promise<BleGattChar[]>;
}

interface BleGattChar {
  properties: { write?: boolean; writeWithoutResponse?: boolean };
  writeValue: (val: BufferSource) => Promise<void>;
  writeValueWithoutResponse?: (val: BufferSource) => Promise<void>;
  startNotifications: () => Promise<void>;
  stopNotifications: () => Promise<void>;
  addEventListener: (ev: string, fn: (e: Event) => void) => void;
  value?: DataView;
}

interface SerialPortLike {
  open: (opts: { baudRate: number; dataBits: number; stopBits: number; parity: string; flowControl: string }) => Promise<void>;
  close: () => Promise<void>;
  setSignals?: (sigs: { dataTerminalReady: boolean; requestToSend: boolean }) => Promise<void>;
  writable: WritableStream<Uint8Array>;
}

type StatusListener = (snap: PrinterStatusSnapshot) => void;

class WebBluetoothPrinterEngine {
  private device: BleDevice | null = null;
  private server: BleGattServer | null = null;
  private txChar: BleGattChar | null = null;
  private rxChar: BleGattChar | null = null;
  private serialPort: SerialPortLike | null = null;
  private serialWriter: WritableStreamDefaultWriter<Uint8Array> | null = null;

  private driver: PrinterDriver = 'cat';
  private connected = false;
  private deviceName = '';
  private isPrinting = false;
  private catState: CatPrinterState = {
    outOfPaper: false,
    coverOpen: false,
    overheat: false,
    lowPower: false,
    paused: false,
    busy: false,
  };
  private lastPreviewDataUrl: string | null = null;
  private listeners = new Set<StatusListener>();

  // Preferences persisted in localStorage
  public autoPrintBill = localStorage.getItem('df_bt_autoprint') !== 'false';
  public paperWidth: 58 | 80 = localStorage.getItem('df_bt_paper') === '80' ? 80 : 58;
  public catEnergy = parseInt(localStorage.getItem('df_cat_energy') || '28000', 10);
  public catSpeed = parseInt(localStorage.getItem('df_cat_speed') || '32', 10);
  public legacyCatInit = localStorage.getItem('df_cat_legacy') === 'true';

  public subscribe(fn: StatusListener): () => void {
    this.listeners.add(fn);
    fn(this.getSnapshot());
    return () => this.listeners.delete(fn);
  }

  public getSnapshot(): PrinterStatusSnapshot {
    return {
      connected: this.driver === 'serial' ? this.connected : this.connected && Boolean(this.server?.connected),
      driver: this.driver,
      deviceName: this.deviceName,
      isPrinting: this.isPrinting,
      catState: { ...this.catState },
      lastPreviewDataUrl: this.lastPreviewDataUrl,
    };
  }

  private emit() {
    const snap = this.getSnapshot();
    this.listeners.forEach((fn) => fn(snap));
  }

  public setAutoPrint(val: boolean) {
    this.autoPrintBill = val;
    localStorage.setItem('df_bt_autoprint', val ? 'true' : 'false');
  }

  public setPaperWidth(w: 58 | 80) {
    this.paperWidth = w;
    localStorage.setItem('df_bt_paper', String(w));
  }

  public setCatEnergy(energy: number) {
    this.catEnergy = energy;
    localStorage.setItem('df_cat_energy', String(energy));
  }

  public setCatSpeed(speed: number) {
    this.catSpeed = speed;
    localStorage.setItem('df_cat_speed', String(speed));
  }

  public setLegacyCatInit(val: boolean) {
    this.legacyCatInit = val;
    localStorage.setItem('df_cat_legacy', val ? 'true' : 'false');
  }

  public isWebBluetoothSupported(): boolean {
    const nav = navigator as NavWithHardware;
    return typeof navigator !== 'undefined' && Boolean(nav.bluetooth);
  }

  public isWebSerialSupported(): boolean {
    const nav = navigator as NavWithHardware;
    return typeof navigator !== 'undefined' && Boolean(nav.serial);
  }

  public async connectCatPrinter(showAllDevices = false): Promise<string> {
    const nav = navigator as NavWithHardware;
    if (!nav.bluetooth) {
      throw new Error('Web Bluetooth requires Chrome, Edge, or Opera over HTTPS or localhost.');
    }

    const reqOpts = showAllDevices
      ? {
          acceptAllDevices: true,
          optionalServices: [CAT_PRINT_SRV, CAT_ADV_SRV, ...ESCPOS_BLE_SERVICES],
        }
      : {
          filters: [{ services: [CAT_ADV_SRV] }, { services: [CAT_PRINT_SRV] }],
          optionalServices: [CAT_PRINT_SRV, CAT_ADV_SRV, ...ESCPOS_BLE_SERVICES],
        };

    const dev = await nav.bluetooth.requestDevice(reqOpts);
    return await this._connectBle(dev);
  }

  public async connectEscPosBle(): Promise<string> {
    const nav = navigator as NavWithHardware;
    if (!nav.bluetooth) {
      throw new Error('Web Bluetooth is not supported in this browser.');
    }

    const dev = await nav.bluetooth.requestDevice({
      acceptAllDevices: true,
      optionalServices: [CAT_PRINT_SRV, CAT_ADV_SRV, ...ESCPOS_BLE_SERVICES],
    });
    return await this._connectBle(dev);
  }

  private async _connectBle(dev: BleDevice): Promise<string> {
    await this.disconnect();
    if (!dev.gatt) throw new Error('Bluetooth GATT unavailable on selected device.');

    this.device = dev;
    this.deviceName = dev.name || 'Bluetooth Printer';

    dev.addEventListener('gattserverdisconnected', () => {
      this.connected = false;
      this.txChar = null;
      this.rxChar = null;
      this.server = null;
      this.emit();
    });

    const srv = await dev.gatt.connect();
    this.server = srv;

    // 1. Try Cat Printer 0xae30 first
    try {
      const catSvc = await srv.getPrimaryService(CAT_PRINT_SRV);
      const tx = await catSvc.getCharacteristic(CAT_PRINT_TX_CHAR);
      const rx = await catSvc.getCharacteristic(CAT_PRINT_RX_CHAR);

      this.txChar = tx;
      this.rxChar = rx;
      this.driver = 'cat';
      this.connected = true;

      await rx.startNotifications();
      rx.addEventListener('characteristicvaluechanged', (ev: Event) => {
        const target = ev.target as unknown as BleGattChar;
        if (!target?.value) return;
        const data = new Uint8Array(target.value.buffer);
        if (data.length >= 7 && data[2] === CAT_CMD.GetDeviceState) {
          const state = data[6];
          this.catState = {
            outOfPaper: !!(state & 0x01),
            coverOpen: !!(state & 0x02),
            overheat: !!(state & 0x04),
            lowPower: !!(state & 0x08),
            paused: !!(state & 0x10),
            busy: !!(state & 0x80),
          };
          this.emit();
        }
      });

      await this._writeCat(makeCatCommand(CAT_CMD.GetDeviceState, [1]));
      await this._prepareCat(this.catSpeed, this.catEnergy);
      this.emit();
      return this.deviceName;
    } catch {
      // Fall through to ESC/POS BLE scan
    }

    // 2. ESC/POS BLE GATT scan
    let writable: BleGattChar | null = null;
    for (const uuid of ESCPOS_BLE_SERVICES) {
      try {
        const svc = await srv.getPrimaryService(uuid);
        const chars = await svc.getCharacteristics();
        for (const c of chars) {
          if (c.properties.write || c.properties.writeWithoutResponse) {
            writable = c;
            break;
          }
        }
        if (writable) break;
      } catch {
        // Check next UUID
      }
    }

    if (!writable) {
      dev.gatt.disconnect();
      throw new Error(`No Cat Printer (0xae30) or writable ESC/POS BLE service found on "${this.deviceName}".`);
    }

    this.txChar = writable;
    this.rxChar = null;
    this.driver = 'escpos_ble';
    this.connected = true;
    this.emit();
    return this.deviceName;
  }

  public async connectSerial(baudRate = 9600): Promise<string> {
    const nav = navigator as NavWithHardware;
    if (!nav.serial) {
      throw new Error('Web Serial requires desktop Chrome or Edge.');
    }
    await this.disconnect();
    const port = await nav.serial.requestPort();
    await port.open({ baudRate, dataBits: 8, stopBits: 1, parity: 'none', flowControl: 'none' });
    if (port.setSignals) {
      await port.setSignals({ dataTerminalReady: true, requestToSend: true }).catch(() => {});
    }

    this.serialPort = port;
    this.serialWriter = port.writable.getWriter();
    this.driver = 'serial';
    this.deviceName = `Serial COM (${baudRate} bps)`;
    this.connected = true;
    this.emit();
    return this.deviceName;
  }

  public async disconnect(): Promise<void> {
    try {
      if (this.rxChar) await this.rxChar.stopNotifications().catch(() => {});
      if (this.device?.gatt?.connected) this.device.gatt.disconnect();
      if (this.serialWriter) {
        this.serialWriter.releaseLock();
        this.serialWriter = null;
      }
      if (this.serialPort) {
        await this.serialPort.close().catch(() => {});
        this.serialPort = null;
      }
    } catch {
      // Ignore cleanup errors
    } finally {
      this.connected = false;
      this.txChar = null;
      this.rxChar = null;
      this.server = null;
      this.emit();
    }
  }

  private async _writeCat(packet: Uint8Array) {
    if (!this.txChar) throw new Error('Cat Printer TX channel unavailable.');
    const buf = packet.buffer.slice(packet.byteOffset, packet.byteOffset + packet.byteLength) as ArrayBuffer;
    if (this.txChar.writeValueWithoutResponse) {
      await this.txChar.writeValueWithoutResponse(buf);
    } else {
      await this.txChar.writeValue(buf);
    }
  }

  private async _prepareCat(speed: number, energy: number) {
    await this._writeCat(makeCatCommand(CAT_CMD.Speed, [speed & 0xff]));
    await this._writeCat(
      makeCatCommand(CAT_CMD.Energy, [
        energy & 0xff,
        (energy >> 8) & 0xff,
        (energy >> 16) & 0xff,
        (energy >> 24) & 0xff,
      ])
    );
    await this._writeCat(makeCatCommand(CAT_CMD.ApplyEnergy, [1]));
  }

  public async catFeed(lines = 80): Promise<void> {
    if (!this.connected || this.driver !== 'cat') return;
    await this._writeCat(makeCatCommand(CAT_CMD.Feed, [lines & 0xff, (lines >> 8) & 0xff]));
  }

  public async catRetract(lines = 40): Promise<void> {
    if (!this.connected || this.driver !== 'cat') return;
    await this._writeCat(makeCatCommand(CAT_CMD.Retract, [lines & 0xff, (lines >> 8) & 0xff]));
  }

  public renderInvoiceToCanvas(inv: Invoice, settings: RestaurantSettings, isTest = false): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.width = CAT_CANVAS_WIDTH;
    const ctx = canvas.getContext('2d')!;

    const wrap = (text: string, maxW: number, font: string): string[] => {
      ctx.font = font;
      const words = String(text || '').split(' ');
      const lines: string[] = [];
      let cur = '';
      for (const w of words) {
        const next = cur ? `${cur} ${w}` : w;
        if (ctx.measureText(next).width > maxW && cur) {
          lines.push(cur);
          cur = w;
        } else {
          cur = next;
        }
      }
      if (cur) lines.push(cur);
      return lines.length ? lines : [''];
    };

    const footerRaw = isTest
      ? 'CAT PRINTER TEST OK!\nDineFlow Cloud POS Verified.'
      : settings.footerNote;
    const footerLines: string[] = [];
    footerRaw.split('\n').forEach((seg) => footerLines.push(...wrap(seg, 360, '17px Arial, sans-serif')));

    let itemsH = 0;
    const rows = inv.items.map((it) => {
      const nameLines = wrap(it.name, 215, 'bold 18px Arial, sans-serif');
      itemsH += Math.max(28, nameLines.length * 22) + 8;
      return { nameLines, qty: it.qty, tot: it.unitPrice * it.qty };
    });

    canvas.height = Math.max(320, 260 + itemsH + 170 + footerLines.length * 24 + 30);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#000000';
    ctx.textBaseline = 'top';

    let y = 12;
    ctx.textAlign = 'center';
    for (const tl of wrap(settings.name.toUpperCase(), 364, 'bold 25px Arial, sans-serif')) {
      ctx.font = 'bold 25px Arial, sans-serif';
      ctx.fillText(tl, 192, y);
      y += 29;
    }

    y += 4;
    ctx.fillStyle = '#000000';
    ctx.fillRect(10, y, 364, 28);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px Arial, sans-serif';
    ctx.fillText('TAX INVOICE / RECEIPT', 192, y + 6);
    y += 36;

    ctx.fillStyle = '#000000';
    ctx.textAlign = 'left';
    ctx.font = 'bold 17px monospace';
    ctx.fillText(`Inv: #${inv.invoiceNumber}`, 10, y);

    const dateStr = new Date(inv.createdAt).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
    ctx.textAlign = 'right';
    ctx.font = '15px monospace';
    ctx.fillText(dateStr, 374, y + 2);
    y += 25;

    ctx.textAlign = 'left';
    ctx.font = '17px Arial, sans-serif';
    ctx.fillText(`Loc: ${inv.tableCode}`, 10, y);
    ctx.textAlign = 'right';
    ctx.fillText(`Guest: ${inv.customerName.slice(0, 14)}`, 374, y);
    y += 24;

    const dash = (py: number) => {
      ctx.save();
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(8, py);
      ctx.lineTo(376, py);
      ctx.stroke();
      ctx.restore();
    };

    dash(y + 3);
    y += 10;

    ctx.font = 'bold 16px Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('ITEM', 10, y);
    ctx.textAlign = 'center';
    ctx.fillText('QTY', 255, y);
    ctx.textAlign = 'right';
    ctx.fillText('AMT', 374, y);
    y += 22;

    dash(y + 2);
    y += 8;

    for (const r of rows) {
      ctx.textAlign = 'left';
      ctx.font = 'bold 18px Arial, sans-serif';
      let iy = y;
      for (const nl of r.nameLines) {
        ctx.fillText(nl, 10, iy);
        iy += 21;
      }
      ctx.textAlign = 'center';
      ctx.font = 'bold 18px monospace';
      ctx.fillText(String(r.qty), 255, y);
      ctx.textAlign = 'right';
      ctx.fillText(`${settings.currencySymbol}${r.tot.toFixed(0)}`, 374, y);
      y = Math.max(iy, y + 23) + 6;
    }

    dash(y + 2);
    y += 10;

    const sumRow = (l: string, v: string, bold = false) => {
      ctx.font = `${bold ? 'bold ' : ''}17px Arial, sans-serif`;
      ctx.textAlign = 'left';
      ctx.fillText(l, 10, y);
      ctx.textAlign = 'right';
      ctx.fillText(v, 374, y);
      y += 23;
    };

    sumRow('Subtotal:', `${settings.currencySymbol}${inv.subtotal.toFixed(2)}`);
    if (inv.discountAmount > 0) sumRow('Discount:', `-${settings.currencySymbol}${inv.discountAmount.toFixed(2)}`);
    if (inv.taxAmount > 0) sumRow(`GST (${inv.taxRate}%):`, `${settings.currencySymbol}${inv.taxAmount.toFixed(2)}`);

    y += 4;
    ctx.fillStyle = '#000000';
    ctx.fillRect(8, y, 368, 38);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('TOTAL', 16, y + 7);
    ctx.textAlign = 'right';
    ctx.fillText(`${settings.currencySymbol}${inv.grandTotal.toFixed(2)}`, 368, y + 7);
    y += 46;

    ctx.fillStyle = '#000000';
    sumRow('Payment:', inv.paymentMethod.toUpperCase(), true);

    dash(y + 2);
    y += 10;

    ctx.textAlign = 'center';
    ctx.font = '16px Arial, sans-serif';
    for (const fl of footerLines) {
      ctx.fillText(fl, 192, y);
      y += 21;
    }
    ctx.font = 'bold 15px Arial, sans-serif';
    ctx.fillText('*** DineFlow POS ***', 192, y + 4);
    y += 26;

    const cropped = document.createElement('canvas');
    cropped.width = CAT_CANVAS_WIDTH;
    cropped.height = Math.min(canvas.height, y);
    cropped.getContext('2d')!.drawImage(canvas, 0, 0);
    this.lastPreviewDataUrl = cropped.toDataURL('image/png');
    this.emit();
    return cropped;
  }

  private buildEscPosBytes(inv: Invoice, settings: RestaurantSettings): Uint8Array {
    const cols = this.paperWidth === 80 ? 48 : 32;
    const bytes: number[] = [];
    const encoder = new TextEncoder();
    const push = (...a: number[]) => bytes.push(...a);
    const line = (s = '') => {
      const safe = s.replaceAll('₹', 'Rs.').replace(/[^\x20-\x7E]/g, '');
      const enc = encoder.encode(safe);
      for (let i = 0; i < enc.length; i++) bytes.push(enc[i]);
      bytes.push(0x0a);
    };
    const row = (l: string, r: string) => {
      const gap = cols - l.length - r.length;
      return gap > 0 ? l + ' '.repeat(gap) + r : l.slice(0, Math.max(1, cols - r.length - 1)) + ' ' + r;
    };

    push(0x1b, 0x40, 0x1b, 0x61, 0x01, 0x1b, 0x45, 0x01, 0x1d, 0x21, 0x11);
    line(settings.name.toUpperCase());
    push(0x1d, 0x21, 0x00, 0x1b, 0x45, 0x00);
    line(`TAX INVOICE #${inv.invoiceNumber}`);
    line('-'.repeat(cols));
    push(0x1b, 0x61, 0x00);
    line(row(`Loc: ${inv.tableCode}`, `Guest: ${inv.customerName.slice(0, 12)}`));
    line('-'.repeat(cols));
    for (const it of inv.items) {
      const tot = (it.unitPrice * it.qty).toFixed(2);
      if (cols === 32) {
        line(it.name);
        line(row(`  ${it.qty} x ${it.unitPrice.toFixed(2)}`, tot));
      } else {
        line(it.name.slice(0, 21).padEnd(22) + String(it.qty).padStart(6) + it.unitPrice.toFixed(2).padStart(9) + tot.padStart(11));
      }
    }
    line('-'.repeat(cols));
    line(row('Subtotal:', `Rs. ${inv.subtotal.toFixed(2)}`));
    if (inv.discountAmount > 0) line(row('Discount:', `-Rs. ${inv.discountAmount.toFixed(2)}`));
    if (inv.taxAmount > 0) line(row(`GST (${inv.taxRate}%):`, `Rs. ${inv.taxAmount.toFixed(2)}`));
    line('='.repeat(cols));
    push(0x1b, 0x45, 0x01, 0x1d, 0x21, 0x01);
    line(row('TOTAL:', `Rs. ${inv.grandTotal.toFixed(2)}`));
    push(0x1d, 0x21, 0x00, 0x1b, 0x45, 0x00);
    line('='.repeat(cols));
    line(row('Payment:', inv.paymentMethod));
    line('-'.repeat(cols));
    push(0x1b, 0x61, 0x01);
    line(settings.footerNote);
    push(0x1b, 0x64, 0x04, 0x1d, 0x56, 0x41, 0x00);
    return new Uint8Array(bytes);
  }

  public async printInvoice(inv: Invoice, settings: RestaurantSettings, isTest = false): Promise<void> {
    if (!this.connected) throw new Error('Bluetooth printer not connected.');
    if (this.isPrinting) throw new Error('Another print job is running.');

    this.isPrinting = true;
    this.emit();
    try {
      if (this.driver === 'cat') {
        const canvas = this.renderInvoiceToCanvas(inv, settings, isTest);
        const ctx = canvas.getContext('2d')!;
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const rgba = new Uint32Array(imgData.data.buffer);
        const bitmap = rgbaToCatBits(rgba, 165);
        const pitch = Math.ceil(canvas.width / 8);

        await this._prepareCat(this.catSpeed, this.catEnergy);
        if (this.legacyCatInit) {
          await this._writeCat(makeCatCommand(CAT_CMD.SetDpi, [50]));
          await this._writeCat(
            makeCatCommand(CAT_CMD.Lattice, [0xaa, 0x55, 0x17, 0x38, 0x44, 0x5f, 0x5f, 0x5f, 0x44, 0x38, 0x2c])
          );
        }

        for (let y = 0; y < canvas.height; y++) {
          const line = bitmap.slice(y * pitch, (y + 1) * pitch);
          await this._writeCat(makeCatCommand(CAT_CMD.Bitmap, line));
          await new Promise((r) => setTimeout(r, 8));
        }

        if (this.legacyCatInit) {
          await this._writeCat(
            makeCatCommand(CAT_CMD.Lattice, [0xaa, 0x55, 0x17, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x17])
          );
        }

        await this._writeCat(makeCatCommand(CAT_CMD.Speed, [8]));
        await this.catFeed(95);
        await this._writeCat(makeCatCommand(CAT_CMD.Speed, [this.catSpeed]));
        await this._writeCat(makeCatCommand(CAT_CMD.GetDeviceState, [1]));
      } else if (this.driver === 'escpos_ble' && this.txChar) {
        const bytes = this.buildEscPosBytes(inv, settings);
        for (let i = 0; i < bytes.length; i += 100) {
          const chunk = bytes.slice(i, i + 100);
          const buf = chunk.buffer.slice(chunk.byteOffset, chunk.byteOffset + chunk.byteLength) as ArrayBuffer;
          if (this.txChar.writeValueWithoutResponse) {
            await this.txChar.writeValueWithoutResponse(buf);
          } else {
            await this.txChar.writeValue(buf);
          }
          await new Promise((r) => setTimeout(r, 20));
        }
      } else if (this.driver === 'serial' && this.serialWriter) {
        const bytes = this.buildEscPosBytes(inv, settings);
        for (let i = 0; i < bytes.length; i += 64) {
          await this.serialWriter.write(bytes.slice(i, i + 64));
          await new Promise((r) => setTimeout(r, 12));
        }
      }
    } finally {
      this.isPrinting = false;
      this.emit();
    }
  }

  public async printKot(order: KitchenOrder, settings: RestaurantSettings): Promise<void> {
    const kotAsInvoice: Invoice = {
      id: order.id,
      invoiceNumber: order.orderNumber,
      tableId: order.tableId,
      tableCode: order.tableCode,
      orderType: order.orderType,
      customerName: `${order.source} KOT`,
      items: order.items,
      subtotal: 0,
      discountAmount: 0,
      taxRate: 0,
      taxAmount: 0,
      grandTotal: 0,
      paymentMethod: 'Cash',
      createdAt: order.createdAt,
    };
    await this.printInvoice(kotAsInvoice, {
      ...settings,
      footerNote: order.notes ? `NOTE: ${order.notes}` : 'KITCHEN ORDER TICKET (KOT)',
    });
  }

  public async printTestReceipt(settings: RestaurantSettings): Promise<void> {
    const sample: Invoice = {
      id: 'test',
      invoiceNumber: 'TEST-' + Math.floor(1000 + Math.random() * 9000),
      tableCode: 'T-01',
      orderType: 'dine-in',
      customerName: this.deviceName || 'Diagnostics',
      items: [
        { id: '1', menuItemId: 'm-1', name: 'Classic Cappuccino', unitPrice: 160, qty: 2, isVeg: true, station: 'Barista' },
        { id: '2', menuItemId: 'm-5', name: 'Paneer Tikka Skewers', unitPrice: 280, qty: 1, isVeg: true, station: 'Tandoor' },
      ],
      subtotal: 600,
      discountAmount: 0,
      taxRate: settings.taxEnabled ? settings.taxRate : 0,
      taxAmount: settings.taxEnabled ? +(600 * (settings.taxRate / 100)).toFixed(2) : 0,
      grandTotal: settings.taxEnabled ? +(600 * (1 + settings.taxRate / 100)).toFixed(2) : 600,
      paymentMethod: 'UPI',
      createdAt: new Date().toISOString(),
    };
    await this.printInvoice(sample, settings, true);
  }
}

export const btPrinterEngine = new WebBluetoothPrinterEngine();

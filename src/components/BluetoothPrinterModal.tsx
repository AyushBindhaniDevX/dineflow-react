import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Bluetooth,
  Cat,
  Plug,
  Power,
  Printer,
  Receipt,
  X,
} from 'lucide-react';
import { btPrinterEngine } from '../services/bluetoothPrinter';
import { useDineFlow } from '../store/DineFlowContext';

export const BluetoothPrinterModal: React.FC = () => {
  const { printerModalOpen, setPrinterModalOpen, printerSnapshot, settings, pushToast } = useDineFlow();
  const [proto, setProto] = useState<'cat' | 'escpos' | 'serial'>('cat');
  const [energy, setEnergy] = useState(btPrinterEngine.catEnergy);
  const [speed, setSpeed] = useState(btPrinterEngine.catSpeed);
  const [autoPrint, setAutoPrint] = useState(btPrinterEngine.autoPrintBill);
  const [showAllScan, setShowAllScan] = useState(false);
  const [legacyInit, setLegacyInit] = useState(btPrinterEngine.legacyCatInit);
  const [baudRate, setBaudRate] = useState(9600);
  const [busyConnecting, setBusyConnecting] = useState(false);

  if (!printerModalOpen) return null;

  const handleConnect = async () => {
    setBusyConnecting(true);
    try {
      let name = '';
      if (proto === 'cat') {
        name = await btPrinterEngine.connectCatPrinter(showAllScan);
      } else if (proto === 'escpos') {
        name = await btPrinterEngine.connectEscPosBle();
      } else {
        name = await btPrinterEngine.connectSerial(baudRate);
      }
      pushToast(`Connected to ${name}`, 'success');
    } catch (err: unknown) {
      if (err instanceof Error && err.name !== 'NotFoundError') {
        pushToast(err.message, 'danger');
      }
    } finally {
      setBusyConnecting(false);
    }
  };

  const handleTestPrint = async () => {
    try {
      await btPrinterEngine.printTestReceipt(settings);
      pushToast('Test receipt sent to thermal printer!', 'success');
    } catch (err: unknown) {
      pushToast(err instanceof Error ? err.message : 'Test print failed', 'danger');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden border border-slate-200">
        {/* Header */}
        <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600/30 border border-blue-400/40 flex items-center justify-center">
              <Bluetooth className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <h3 className="font-display font-bold text-base">Bluetooth POS Printer Center</h3>
              <p className="text-xs text-slate-400">
                opuu/cat-printer (0xaf30/0xae30) &bull; ESC/POS BLE &bull; Serial
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setPrinterModalOpen(false)}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          {/* Status Card */}
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Connection Status
              </div>
              <div className="font-bold text-slate-900 text-sm mt-0.5">
                {printerSnapshot.connected
                  ? `${printerSnapshot.deviceName} (${printerSnapshot.driver.toUpperCase()})`
                  : 'Disconnected'}
              </div>
            </div>
            <span
              className={`px-3 py-1 rounded-full text-xs font-bold ${
                printerSnapshot.connected
                  ? 'bg-emerald-100 text-emerald-700'
                  : 'bg-slate-200 text-slate-600'
              }`}
            >
              {printerSnapshot.connected ? 'READY' : 'OFFLINE'}
            </span>
          </div>

          {/* Cat Printer Live RX Telemetry */}
          {printerSnapshot.connected && printerSnapshot.driver === 'cat' && (
            <div className="grid grid-cols-4 gap-2">
              <div className="p-2 rounded-xl bg-slate-50 border border-slate-200 text-center">
                <div className="text-[10px] text-slate-500">Paper</div>
                <div
                  className={`text-xs font-bold ${
                    printerSnapshot.catState.outOfPaper ? 'text-rose-600' : 'text-emerald-600'
                  }`}
                >
                  {printerSnapshot.catState.outOfPaper ? 'Empty' : 'OK'}
                </div>
              </div>
              <div className="p-2 rounded-xl bg-slate-50 border border-slate-200 text-center">
                <div className="text-[10px] text-slate-500">Head Temp</div>
                <div
                  className={`text-xs font-bold ${
                    printerSnapshot.catState.overheat ? 'text-rose-600' : 'text-emerald-600'
                  }`}
                >
                  {printerSnapshot.catState.overheat ? 'Hot!' : 'OK'}
                </div>
              </div>
              <div className="p-2 rounded-xl bg-slate-50 border border-slate-200 text-center">
                <div className="text-[10px] text-slate-500">Battery</div>
                <div
                  className={`text-xs font-bold ${
                    printerSnapshot.catState.lowPower ? 'text-amber-600' : 'text-emerald-600'
                  }`}
                >
                  {printerSnapshot.catState.lowPower ? 'Low' : 'OK'}
                </div>
              </div>
              <div className="p-2 rounded-xl bg-slate-50 border border-slate-200 text-center">
                <div className="text-[10px] text-slate-500">State</div>
                <div className="text-xs font-bold text-slate-800">
                  {printerSnapshot.isPrinting ? 'Printing' : 'Idle'}
                </div>
              </div>
            </div>
          )}

          {/* Protocol Picker */}
          <div>
            <div className="text-xs font-bold text-slate-600 mb-2">Printer Protocol</div>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'cat' as const, title: 'Cat BLE', sub: 'SC03h, GB01, GT01', icon: Cat },
                { id: 'escpos' as const, title: 'ESC/POS BLE', sub: 'Standard BLE', icon: Bluetooth },
                { id: 'serial' as const, title: 'Serial / USB', sub: 'COM Port / USB', icon: Plug },
              ].map((item) => {
                const Icon = item.icon;
                const active = proto === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setProto(item.id)}
                    className={`p-2.5 rounded-2xl border text-center cursor-pointer transition ${
                      active
                        ? 'bg-blue-50 border-blue-500 text-blue-900'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className={`w-4 h-4 mx-auto mb-1 ${active ? 'text-blue-600' : 'text-slate-400'}`} />
                    <div className="text-xs font-bold">{item.title}</div>
                    <div className="text-[10px] text-slate-500">{item.sub}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Cat Printer Config */}
          {proto === 'cat' && (
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Print Darkness (Energy)
                  </label>
                  <select
                    value={energy}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      setEnergy(val);
                      btPrinterEngine.setCatEnergy(val);
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium"
                  >
                    <option value={16000}>Light (16000)</option>
                    <option value={28000}>Standard (28000)</option>
                    <option value={40000}>Dark Bold (40000)</option>
                    <option value={56000}>Extra Dark (56000)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Print Speed
                  </label>
                  <select
                    value={speed}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      setSpeed(val);
                      btPrinterEngine.setCatSpeed(val);
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium"
                  >
                    <option value={16}>Crisp Slow (16)</option>
                    <option value={32}>Balanced (32)</option>
                    <option value={48}>Fast (48)</option>
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showAllScan}
                  onChange={(e) => setShowAllScan(e.target.checked)}
                  className="rounded border-slate-300"
                />
                Show all Bluetooth devices during scan (if SC03h doesn&apos;t filter under 0xaf30)
              </label>

              <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={legacyInit}
                  onChange={(e) => {
                    setLegacyInit(e.target.checked);
                    btPrinterEngine.setLegacyCatInit(e.target.checked);
                  }}
                  className="rounded border-slate-300"
                />
                Legacy Cat DPI/Lattice init (enable if feed runs but paper is blank)
              </label>
            </div>
          )}

          {proto === 'serial' && (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Serial Baud Rate</label>
              <select
                value={baudRate}
                onChange={(e) => setBaudRate(parseInt(e.target.value, 10))}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-medium"
              >
                <option value={9600}>9600 bps (Standard Bluetooth COM)</option>
                <option value={19200}>19200 bps</option>
                <option value={38400}>38400 bps</option>
                <option value={115200}>115200 bps (High-Speed USB)</option>
              </select>
            </div>
          )}

          {/* Action Buttons */}
          <div className="space-y-2">
            {!printerSnapshot.connected ? (
              <button
                type="button"
                disabled={busyConnecting}
                onClick={handleConnect}
                className="w-full py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer transition"
              >
                <Bluetooth className="w-4 h-4" />
                <span>
                  {busyConnecting
                    ? 'Connecting...'
                    : proto === 'cat'
                    ? 'Connect Cat Printer (Web Bluetooth)'
                    : proto === 'escpos'
                    ? 'Connect ESC/POS BLE Printer'
                    : 'Connect Serial / USB Port'}
                </span>
              </button>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  disabled={printerSnapshot.isPrinting}
                  onClick={handleTestPrint}
                  className="col-span-2 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Receipt className="w-4 h-4" />
                  <span>{printerSnapshot.isPrinting ? 'Printing...' : 'Print Test Slip'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => btPrinterEngine.disconnect()}
                  className="py-2.5 rounded-2xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-sm flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Power className="w-4 h-4" />
                  <span>Unpair</span>
                </button>
              </div>
            )}

            {printerSnapshot.connected && printerSnapshot.driver === 'cat' && (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => btPrinterEngine.catFeed(80)}
                  className="py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ArrowUp className="w-3.5 h-3.5" /> Feed Paper
                </button>
                <button
                  type="button"
                  onClick={() => btPrinterEngine.catRetract(40)}
                  className="py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ArrowDown className="w-3.5 h-3.5" /> Retract Paper
                </button>
              </div>
            )}
          </div>

          {/* Live Thermal Bitmap Preview */}
          {printerSnapshot.lastPreviewDataUrl && (
            <div className="p-3 rounded-2xl bg-slate-100 border border-slate-200 text-center">
              <div className="text-[11px] font-bold text-slate-500 mb-2">
                Last Printed 384px Thermal Receipt Preview
              </div>
              <img
                src={printerSnapshot.lastPreviewDataUrl}
                alt="Thermal Bitmap Preview"
                className="mx-auto max-w-[230px] border border-slate-300 rounded-lg bg-white shadow-xs"
              />
            </div>
          )}

          {/* Auto-Print Toggle */}
          <label className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between cursor-pointer">
            <div>
              <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <Printer className="w-3.5 h-3.5 text-blue-600" /> Auto-Print Bills on POS Settle
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Dispatches thermal bill automatically after checkout without extra clicks
              </div>
            </div>
            <input
              type="checkbox"
              checked={autoPrint}
              onChange={(e) => {
                setAutoPrint(e.target.checked);
                btPrinterEngine.setAutoPrint(e.target.checked);
              }}
              className="w-4 h-4 accent-blue-600"
            />
          </label>
        </div>
      </div>
    </div>
  );
};

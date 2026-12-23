import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  FileCheck,
  Printer,
  CheckCircle,
  Building2,
  Calendar,
  AlertTriangle,
  Clock,
  Layers,
  ArrowRight,
} from 'lucide-react';
import salesService from '../../../services/salesService';
import Button from '../../../components/ui/Button';
import Card from '../../../components/ui/Card';
import Badge from '../../../components/ui/Badge';
import LoadingSkeleton from '../../../components/ui/LoadingSkeleton';

const QUOTATION_TEMPLATES = {
  'On-Grid Solar Rooftop': {
    terms: "1. GST is inclusive in the rate quoted for On-Grid Solar Rooftop System.\n2. Material will be dispatched within 7 days from 100% payment received.\n3. Scope of Work: Supply, Transportation, Installation & Commissioning with Net Metering.",
    benefits: "1) 5 Year's On-Grid Inverter on-site warranty*.\n2) 25 Year's Solar PV Module performance warranty*.\n3) 1 Year's Comprehensive maintenance of solar system.\n4) Wifi-stick/GPRS/LAN for data monitoring system.",
    bos: [
      { item: 'Solar PV Modules', make: 'ADANI / WAAREE / PAHAL', qty: 'As per kW' },
      { item: 'On-Grid Inverter', make: 'SUNGROW / DEYE / HAVELLS', qty: '1' },
      { item: 'Mounting Structure', make: 'HDGI (60 Micron) Box Pipe OR C-Channel', qty: 'As per design' },
      { item: 'ACDB / DCDB & Earthing', make: 'ISI APPROVED', qty: '1 Set' },
      { item: 'Cables & Accessories', make: 'Reputed Make', qty: 'As per design' },
    ],
  },
  'Hybrid Solar Rooftop': {
    terms: "1. GST is inclusive in the rate quoted for Hybrid Energy Storage System.\n2. Material will be dispatched 7 days from the date of 100% Payment Received.\n3. Scope of Work: Supply of Material, Transportation, Installation & Commissioning.",
    benefits: "1) 5 Year's Hybrid Inverter on-site warranty*.\n2) 10 Year's OR 6000 Cycle Battery Packs warranty*.\n3) 1 Year's Comprehensive maintenance of solar system.\n4) Wifi-stick/GPRS/LAN/Bluetooth for data monitoring system.",
    bos: [
      { item: 'Hybrid Inverter', make: 'DEYE / CELLCRONICS / ENERTECH', qty: '1' },
      { item: 'LFP Battery Pack Sets', make: 'TERRAVOLT / ENERTECH', qty: '1' },
      { item: 'Mounting Structure (IF APPLICABLE)', make: 'HDGI (60 Micron) Box Pipe OR C-Channel', qty: 'As per design' },
      { item: 'Cables', make: 'Reputed Make', qty: 'As per design' },
      { item: 'Other Accessories', make: 'ISI APPROVED', qty: 'As per design' },
    ],
  },
  'Commercial Solar Rooftop': {
    terms: "1. GST extra/inclusive as per commercial terms.\n2. Material dispatch within 10-15 days from PO & advance.\n3. Scope: Supply, Engineering, Installation, Testing & Commissioning.",
    benefits: "1) Accelerated Depreciation (AD) Tax Benefit up to 40%*.\n2) 5-10 Year's Inverter & 25 Year's Module performance warranty*.\n3) ROI within 3 to 4 years.",
    bos: [
      { item: 'Commercial Solar PV Modules', make: 'ADANI / WAAREE', qty: 'As per kW' },
      { item: 'String Inverter', make: 'SUNGROW / HAVELLS / DEYE', qty: 'As per design' },
      { item: 'Mounting Structure', make: 'HDGI / Aluminum Rail', qty: 'As per design' },
      { item: 'LT Panel / ACDB / DCDB', make: 'CPRI / ISI APPROVED', qty: '1 Set' },
    ],
  },
  'Industrial Solar Rooftop': {
    terms: "1. GST as applicable.\n2. Delivery within 15-21 days from confirmed PO.\n3. CEIG / DISCOM statutory approvals as per scope.",
    benefits: "1) High-efficiency Industrial Solar Generation.\n2) 40% Accelerated Depreciation & Electricity Duty Savings*.\n3) SCADA / Remote Monitoring System.",
    bos: [
      { item: 'Industrial Solar PV Modules', make: 'ADANI / WAAREE', qty: 'As per kW' },
      { item: 'Industrial String Inverter', make: 'SUNGROW / HAVELLS', qty: 'As per design' },
      { item: 'Heavy Duty Mounting Structure', make: 'HDGI 80 Micron', qty: 'As per design' },
      { item: 'AC/DC Protection & Earthing', make: 'ISI / CEIG Approved', qty: '1 Lot' },
    ],
  },
  'Ground Mounted': {
    terms: "1. GST & Civil foundation as per site soil test.\n2. Delivery & execution schedule as per milestone chart.\n3. CEIG, GEDA & DISCOM approvals included as per contract.",
    benefits: "1) Utility-scale high-yield Ground Mounted Solar Plant.\n2) 25 Year's Module linear power warranty*.\n3) Complete O&M and SCADA monitoring support.",
    bos: [
      { item: 'Solar PV Modules (Bifacial/Mono)', make: 'ADANI / WAAREE', qty: 'As per MW/kW' },
      { item: 'Central / String Inverters', make: 'SUNGROW / HAVELLS', qty: 'As per design' },
      { item: 'Ground Mount MMS Structure', make: 'HDGI Hot-Dip Galvanized', qty: 'As per design' },
      { item: 'Transformer, HT/LT Panel & LA', make: 'IS / IEC Approved', qty: '1 Lot' },
    ],
  },
};

export const QuoteDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [quote, setQuote] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchQuote();
  }, [id]);

  const fetchQuote = async () => {
    try {
      setLoading(true);
      const res = await salesService.getQuote(id);
      setQuote(res.data?.data || res.data);
    } catch (err) {
      console.error('Failed to load quotation:', err);
      setError('Quotation could not be loaded.');
    } finally {
      setLoading(false);
    }
  };

  const handleAccept = async () => {
    if (!window.confirm('Mark this quotation as accepted by the customer?')) return;
    try {
      setActionLoading(true);
      await salesService.acceptQuote(id);
      fetchQuote();
    } catch (err) {
      alert(err.response?.data?.message || 'Error accepting quote');
    } finally {
      setActionLoading(false);
    }
  };

  const handleConvert = async () => {
    if (!window.confirm('Convert this accepted quotation into an active Sales Order?')) return;
    try {
      setActionLoading(true);
      const res = await salesService.convertQuote(id);
      const newOrderId = res.data?.data?.id;
      alert('Quotation successfully converted to Sales Order!');
      if (newOrderId) {
        navigate(`/app/sales/orders/${newOrderId}`);
      } else {
        fetchQuote();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Error converting quote to sales order');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 max-w-4xl mx-auto">
        <LoadingSkeleton count={8} />
      </div>
    );
  }

  if (error || !quote) {
    return (
      <div className="max-w-xl mx-auto py-16 text-center">
        <AlertTriangle className="w-12 h-12 text-rose-500 mx-auto mb-3" />
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">Quotation Not Found</h2>
        <p className="text-sm text-slate-500 mt-1 mb-4">{error || 'This proposal does not exist.'}</p>
        <Button variant="outline" onClick={() => navigate('/app/sales/quotes')}>
          Back to Quotations
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-16">
      {/* Top Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 print:hidden">
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate('/app/sales/quotes')}
            className="p-2 text-slate-500 hover:text-slate-800"
          >
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                {quote.quote_number}
              </h1>
              <Badge variant={quote.status === 'accepted' ? 'success' : quote.status === 'converted' ? 'info' : 'warning'}>
                {quote.status}
              </Badge>
              {quote.is_final && (
                <Badge variant="success">FINAL</Badge>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Issued: {quote.quote_date || 'N/A'} • Valid Until: {quote.valid_until || 'No Expiry'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="outline"
            disabled={actionLoading}
            onClick={async () => {
              if (!window.confirm('Create a revised quotation (-R1)?')) return;
              try {
                setActionLoading(true);
                const res = await salesService.reviseQuote
                  ? await salesService.reviseQuote(id)
                  : await (await import('../../../services/api')).default.post(`/sales/quotes/${id}/revise`);
                const newId = res?.data?.data?.id || res?.data?.id || res?.id;
                if (newId) navigate(`/app/sales/quotes/${newId}`);
                else fetchQuote();
              } catch (err) {
                alert(err.response?.data?.message || 'Error creating revised quotation');
              } finally {
                setActionLoading(false);
              }
            }}
            className="gap-2"
          >
            Revise (-R)
          </Button>

          {!quote.is_final && (
            <Button
              variant="outline"
              disabled={actionLoading}
              onClick={async () => {
                if (!window.confirm('Mark this quotation as FINAL?')) return;
                try {
                  setActionLoading(true);
                  const api = (await import('../../../services/api')).default;
                  await api.post(`/sales/quotes/${id}/mark-final`);
                  fetchQuote();
                } catch (err) {
                  alert(err.response?.data?.message || 'Only Sales Manager or Field Sales can mark as Final');
                } finally {
                  setActionLoading(false);
                }
              }}
              className="gap-2 border-emerald-500 text-emerald-700 hover:bg-emerald-50"
            >
              <CheckCircle className="w-4 h-4" />
              Mark as Final
            </Button>
          )}

          {['draft', 'sent'].includes(quote.status) && (
            <Button
              variant="primary"
              disabled={actionLoading}
              onClick={handleAccept}
              className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              <CheckCircle className="w-4 h-4" />
              Accept Quote
            </Button>
          )}

          {quote.status === 'accepted' && (
            <Button
              variant="primary"
              disabled={actionLoading}
              onClick={handleConvert}
              className="gap-2 bg-indigo-600 hover:bg-indigo-700 text-white"
            >
              <Layers className="w-4 h-4" />
              Convert to Sales Order
            </Button>
          )}

          <Button variant="outline" onClick={() => window.print()} className="gap-2">
            <Printer className="w-4 h-4" />
            Print / PDF
          </Button>
        </div>
      </div>

      {/* Printable Quotation Sheet */}
            <div id="printable-quote" className="bg-white border-2 border-slate-800 shadow-sm overflow-hidden text-slate-900 print:border-2 print:shadow-none">
        <div className="border-b-2 border-slate-800 p-4 flex items-center justify-between gap-4">
          <img src="/logos/green_clean_logo.png" alt="GreenClean Logo" className="h-16 object-contain shrink-0" />
          <div className="text-center flex-1">
            <h1 className="text-2xl font-black tracking-wide text-slate-900">GREENCLEAN POWER SOLUTION</h1>
            <p className="text-xs font-bold text-slate-800 mt-0.5">FF-54 SIDDHESHWAR HALLMARK, AJWA ROAD, VADODARA-390019 (GUJ)</p>
            <div className="flex flex-wrap justify-center gap-x-6 gap-y-0.5 text-[11px] font-semibold text-slate-700 mt-1">
              <span>CONTACT NO:- 757-4031-782</span>
              <span>GST NO:- 24AAVFG4170G1Z8</span>
              <span>Website:- www.greencleanpower.in</span>
              <span>Email id:- info@greencleanpower.in</span>
            </div>
          </div>
          <img src="/logos/map_logo.png" alt="Trusted Solar EPC" className="h-16 object-contain shrink-0" />
        </div>

        <div className="bg-[#162A5C] text-white text-center py-1.5 font-bold text-sm tracking-widest uppercase border-b-2 border-slate-800">
          QUOTATION {quote.quotation_type ? `— ${quote.quotation_type}` : ''}
        </div>

        <div className="p-4 space-y-2 text-xs border-b border-slate-800">
          <div className="flex justify-between font-bold">
            <span>Quotation No. : {quote.quote_number}</span>
            <span>Date : {quote.quote_date ? new Date(quote.quote_date).toLocaleDateString('en-GB') : ''}</span>
          </div>
          <div className="pt-2 space-y-1">
            <p className="font-semibold">To,</p>
            <p className="font-bold text-sm">{quote.customer?.company_name || quote.customer?.name || 'Customer'}</p>
            {quote.customer?.address && <p><span className="font-bold">Add.:-</span> {quote.customer.address}</p>}
            <p><span className="font-bold">CONTACT PERSON:</span> {quote.customer?.name || 'N/A'}</p>
            <p><span className="font-bold">CONTACT NO.:</span> {quote.customer?.phone || 'N/A'}</p>
            {quote.subject && <p className="pt-1"><span className="font-bold">Subject :-</span> {quote.subject}</p>}
            <p className="pt-2 italic">Dear Sir, We acknowledge with thanks to receipt of your inquiry; we are very pleased to offer you our best prices as per standard rates:</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse border-b border-slate-800">
            <thead>
              <tr className="bg-[#162A5C] text-white text-center">
                <th className="border border-slate-700 px-2 py-2">Sr No.</th>
                <th className="border border-slate-700 px-2 py-2 text-left">Description of Work</th>
                <th className="border border-slate-700 px-2 py-2">HSN Code</th>
                <th className="border border-slate-700 px-2 py-2">Unit</th>
                <th className="border border-slate-700 px-2 py-2 text-right">Qty</th>
                <th className="border border-slate-700 px-2 py-2 text-right">Rate</th>
                <th className="border border-slate-700 px-2 py-2 text-right">Taxable Amount</th>
                <th className="border border-slate-700 px-2 py-2 text-right">Tax</th>
                <th className="border border-slate-700 px-2 py-2 text-right">Tax Amount</th>
                <th className="border border-slate-700 px-2 py-2 text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {(quote.items || []).map((it, idx) => {
                const qty = Number(it.quantity) || 0;
                const rate = Number(it.unit_price ?? it.price ?? 0);
                const taxable = qty * rate;
                const taxAmt = Number(it.tax || 0);
                const taxPct = taxable > 0 ? Math.round((taxAmt / taxable) * 10000) / 100 : 0;
                return (
                  <tr key={it.id || idx} className="text-slate-900">
                    <td className="border border-slate-800 px-2 py-2 text-center font-bold">{idx + 1}</td>
                    <td className="border border-slate-800 px-2 py-2 font-medium">{it.description || it.product?.name || 'Item'}</td>
                    <td className="border border-slate-800 px-2 py-2 text-center">{it.hsn_code || it.product?.sku || '-'}</td>
                    <td className="border border-slate-800 px-2 py-2 text-center">{it.unit || it.product?.unit?.short_name || '-'}</td>
                    <td className="border border-slate-800 px-2 py-2 text-right">{qty.toFixed(1)}</td>
                    <td className="border border-slate-800 px-2 py-2 text-right">{rate.toLocaleString('en-IN')}</td>
                    <td className="border border-slate-800 px-2 py-2 text-right">{taxable.toLocaleString('en-IN')}</td>
                    <td className="border border-slate-800 px-2 py-2 text-right">{taxPct}%</td>
                    <td className="border border-slate-800 px-2 py-2 text-right">{taxAmt.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                    <td className="border border-slate-800 px-2 py-2 text-right font-bold">{Number(it.subtotal || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                  </tr>
                );
              })}
              <tr>
                <td colSpan={9} className="border border-slate-800 px-3 py-1.5 text-right font-bold">Grand Total</td>
                <td className="border border-slate-800 px-2 py-1.5 text-right font-bold">{Number(Number(quote.subtotal || 0) + Number(quote.tax || 0)).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
              </tr>
              <tr>
                <td colSpan={9} className="border border-slate-800 px-3 py-1.5 text-right font-bold">Discount / Round Off</td>
                <td className="border border-slate-800 px-2 py-1.5 text-right font-bold">{Number(quote.discount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
              </tr>
              <tr>
                <td colSpan={9} className="border border-slate-800 px-3 py-1.5 text-right font-bold">Total Payable Amount</td>
                <td className="border border-slate-800 px-2 py-1.5 text-right font-bold">{Number(quote.grand_total || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="bg-[#162A5C] text-white text-center py-1 font-bold text-xs underline">Terms &amp; Conditions:</div>
        <div className="p-3 text-xs whitespace-pre-line border-b border-slate-800">
          {quote.terms_and_conditions || QUOTATION_TEMPLATES[quote.quotation_type]?.terms || quote.terms || QUOTATION_TEMPLATES['Hybrid Solar Rooftop'].terms}
        </div>

        <div className="bg-[#162A5C] text-white text-center py-1 font-bold text-xs underline">Benefits:</div>
        <div className="p-3 text-xs whitespace-pre-line border-b border-slate-800">
          {quote.benefits || QUOTATION_TEMPLATES[quote.quotation_type]?.benefits || QUOTATION_TEMPLATES['Hybrid Solar Rooftop'].benefits}
        </div>

        <div className="bg-[#162A5C] text-white text-center py-1 font-bold text-xs underline">Payment Terms &amp; Bank Details:</div>
        <div className="grid grid-cols-1 md:grid-cols-2 border-b border-slate-800 text-xs">
          <div className="p-3 border-b md:border-b-0 md:border-r border-slate-800 whitespace-pre-line">
            {quote.payment_terms || "1) Advance at the time of work order:- 30% (NON-REFUNDABLE)\n2) At the time of dispatch:- 100% (Balance Amount)\n3) All payment should be done in favour of \"Greenclean Power Solution\" only"}
          </div>
          <div className="p-3 space-y-0.5 font-semibold">
            <p>Company Name:- Greenclean Power Solution</p>
            <p>Bank Name:- ICICI BANK</p>
            <p>Account No.:- 777705170720</p>
            <p>IFSC:- ICIC0007619</p>
            <p>Branch:- SAYAJIPURA</p>
          </div>
        </div>

        {/* B.O.S Table */}
        <div className="bg-[#162A5C] text-white text-center py-1 font-bold text-xs underline">B.O.S</div>
        <table className="w-full text-xs border-collapse border-b border-slate-800">
          <tbody>
            {(quote.bos_items && quote.bos_items.length > 0 ? quote.bos_items : (QUOTATION_TEMPLATES[quote.quotation_type]?.bos || QUOTATION_TEMPLATES['Hybrid Solar Rooftop'].bos)).map((b, i) => (
              <tr key={i} className="text-slate-900">
                <td className="border border-slate-800 px-2 py-1.5 text-center font-bold w-12">{i + 1}</td>
                <td className="border border-slate-800 px-3 py-1.5 font-bold">{b.item}</td>
                <td className="border border-slate-800 px-3 py-1.5 text-center">{b.make}</td>
                <td className="border border-slate-800 px-3 py-1.5 text-center w-28">{b.qty}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="p-3 flex flex-col sm:flex-row justify-between items-start sm:items-end gap-3">
          <div className="bg-amber-300/80 border border-slate-800 px-3 py-1.5 text-[11px] font-semibold space-y-0.5">
            <p>Note:- Any Disputes are Subject to Vadodara Jurisdiction.</p>
            <p>* Any differences will be paid as actual by consumer</p>
            <p>* All warranty terms are respective to OEM Terms &amp; Condition</p>
          </div>
          <div className="bg-[#162A5C] text-white px-6 py-2 text-center font-bold text-xs">
            <p>Your's Sincerely</p>
            <p>GreenClean Power Solution</p>
          </div>
        </div>
        <div className="px-4 py-3 border-t border-slate-200 flex flex-wrap items-center justify-center gap-5 bg-slate-50/50">
          {['adani.png', 'waaree.png', 'deye.png', 'havells.png', 'sungrow.png', 'pahal.png', 'vsole.png', 'xwatt.png', 'jpwpltmax.png'].map((logo) => (
            <img key={logo} src={`/logos/${logo}`} alt={logo} className="h-7 object-contain" />
          ))}
        </div>
      </div>
    </div>
  );
};

export default QuoteDetails;

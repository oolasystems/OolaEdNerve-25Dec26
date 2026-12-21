<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class FinanceOperationsController extends Controller
{
    private function tenant(Request $r): int
    {
        abort_unless($r->user()?->institution_id, 403, 'Institution account required.');
        return (int) $r->user()->institution_id;
    }

    private function permit(Request $r, string $permission): void
    {
        abort_unless($r->user() && ($r->user()->hasRole('institution_admin') || $r->user()->hasPermission($permission)), 403, 'Not authorised for this finance operation.');
    }

    private function nextNumber(int $tenant, string $table, string $column, string $prefix): string
    {
        $next = DB::table($table)->where('institution_id',$tenant)->count() + 1;
        return $prefix.'-'.now()->format('Y').'-'.str_pad((string)$next,5,'0',STR_PAD_LEFT);
    }

    public function suppliers(Request $r) {
        $this->permit($r,'finance.procurement.view');
        return response()->json(['suppliers'=>DB::table('finance_suppliers')->where('institution_id',$this->tenant($r))->orderBy('name')->get()]);
    }
    public function storeSupplier(Request $r) {
        $this->permit($r,'finance.procurement.manage'); $t=$this->tenant($r);
        $d=$r->validate(['code'=>['required','string','max:40',Rule::unique('finance_suppliers')->where('institution_id',$t)],'name'=>'required|string|max:180','gstin'=>'nullable|string|size:15','email'=>'nullable|email','phone'=>'nullable|string|max:30','address'=>'nullable|string']);
        $id=DB::table('finance_suppliers')->insertGetId($d+['institution_id'=>$t,'created_at'=>now(),'updated_at'=>now()]);
        return response()->json(['supplier'=>DB::table('finance_suppliers')->find($id)],201);
    }
    public function items(Request $r) {
        $this->permit($r,'finance.inventory.view');
        return response()->json(['items'=>DB::table('finance_inventory_items')->where('institution_id',$this->tenant($r))->orderBy('name')->get()]);
    }
    public function storeItem(Request $r) {
        $this->permit($r,'finance.inventory.manage'); $t=$this->tenant($r);
        $d=$r->validate(['sku'=>['required','string','max:60',Rule::unique('finance_inventory_items')->where('institution_id',$t)],'name'=>'required|string|max:180','unit'=>'required|string|max:20','reorder_level'=>'nullable|numeric|min:0','default_rate'=>'nullable|numeric|min:0','gst_rate'=>'nullable|numeric|min:0|max:100','hsn_sac'=>'nullable|string|max:20']);
        $id=DB::table('finance_inventory_items')->insertGetId($d+['institution_id'=>$t,'created_at'=>now(),'updated_at'=>now()]);
        return response()->json(['item'=>DB::table('finance_inventory_items')->find($id)],201);
    }
    public function warehouses(Request $r) {
        $this->permit($r,'finance.inventory.view');
        return response()->json(['warehouses'=>DB::table('finance_warehouses')->where('institution_id',$this->tenant($r))->orderBy('name')->get()]);
    }
    public function storeWarehouse(Request $r) {
        $this->permit($r,'finance.inventory.manage'); $t=$this->tenant($r);
        $d=$r->validate(['code'=>['required','string','max:40',Rule::unique('finance_warehouses')->where('institution_id',$t)],'name'=>'required|string|max:150','location'=>'nullable|string|max:255']);
        $id=DB::table('finance_warehouses')->insertGetId($d+['institution_id'=>$t,'created_at'=>now(),'updated_at'=>now()]);
        return response()->json(['warehouse'=>DB::table('finance_warehouses')->find($id)],201);
    }
    public function requisitions(Request $r) {
        $this->permit($r,'finance.procurement.view'); $t=$this->tenant($r);
        $rows=DB::table('finance_purchase_requisitions')->where('institution_id',$t)->orderByDesc('id')->get();
        foreach($rows as $row) $row->lines=DB::table('finance_purchase_requisition_lines')->where('requisition_id',$row->id)->get();
        return response()->json(['requisitions'=>$rows]);
    }
    public function storeRequisition(Request $r) {
        $this->permit($r,'finance.procurement.manage'); $t=$this->tenant($r);
        $d=$r->validate(['department'=>'nullable|string|max:150','required_by'=>'nullable|date','purpose'=>'required|string|max:2000','lines'=>'required|array|min:1','lines.*.item_id'=>'required|integer','lines.*.quantity'=>'required|numeric|min:0.001','lines.*.estimated_rate'=>'required|numeric|min:0']);
        $id=DB::transaction(function() use($d,$t,$r) {
            foreach($d['lines'] as $line) abort_unless(DB::table('finance_inventory_items')->where('id',$line['item_id'])->where('institution_id',$t)->exists(),422,'Invalid inventory item.');
            $id=DB::table('finance_purchase_requisitions')->insertGetId(['institution_id'=>$t,'requisition_number'=>$this->nextNumber($t,'finance_purchase_requisitions','requisition_number','PR'),'requested_by'=>$r->user()->id,'department'=>$d['department']??null,'required_by'=>$d['required_by']??null,'purpose'=>$d['purpose'],'status'=>'submitted','created_at'=>now(),'updated_at'=>now()]);
            foreach($d['lines'] as $line) DB::table('finance_purchase_requisition_lines')->insert($line+['requisition_id'=>$id,'created_at'=>now(),'updated_at'=>now()]);
            return $id;
        });
        return response()->json(['requisition'=>DB::table('finance_purchase_requisitions')->find($id)],201);
    }
    public function approveRequisition(Request $r,int $id) {
        $this->permit($r,'finance.procurement.approve'); $t=$this->tenant($r);
        $row=DB::table('finance_purchase_requisitions')->where('institution_id',$t)->where('id',$id)->first();
        abort_unless($row && $row->status==='submitted',404,'Submitted requisition not found.');
        abort_if((int)$row->requested_by===(int)$r->user()->id,422,'Maker cannot approve own requisition.');
        DB::table('finance_purchase_requisitions')->where('id',$id)->update(['status'=>'approved','approved_by'=>$r->user()->id,'approved_at'=>now(),'updated_at'=>now()]);
        return response()->json(['message'=>'Requisition approved.']);
    }
    public function purchaseOrders(Request $r) {
        $this->permit($r,'finance.procurement.view'); $t=$this->tenant($r);
        $rows=DB::table('finance_purchase_orders')->where('institution_id',$t)->orderByDesc('id')->get();
        foreach($rows as $row) $row->lines=DB::table('finance_purchase_order_lines')->where('purchase_order_id',$row->id)->get();
        return response()->json(['purchase_orders'=>$rows]);
    }
    public function storePurchaseOrder(Request $r) {
        $this->permit($r,'finance.procurement.manage'); $t=$this->tenant($r);
        $d=$r->validate(['supplier_id'=>'required|integer','requisition_id'=>'nullable|integer','order_date'=>'required|date','expected_date'=>'nullable|date|after_or_equal:order_date','lines'=>'required|array|min:1','lines.*.item_id'=>'required|integer','lines.*.quantity'=>'required|numeric|min:0.001','lines.*.unit_rate'=>'required|numeric|min:0','lines.*.gst_rate'=>'nullable|numeric|min:0|max:100']);
        abort_unless(DB::table('finance_suppliers')->where('id',$d['supplier_id'])->where('institution_id',$t)->exists(),422,'Invalid supplier.');
        if(!empty($d['requisition_id'])) abort_unless(DB::table('finance_purchase_requisitions')->where('id',$d['requisition_id'])->where('institution_id',$t)->where('status','approved')->exists(),422,'Purchase order requires an approved requisition.');
        $id=DB::transaction(function() use($d,$t,$r) {
            $subtotal=0;$tax=0;$prepared=[];
            foreach($d['lines'] as $line) {
                abort_unless(DB::table('finance_inventory_items')->where('id',$line['item_id'])->where('institution_id',$t)->exists(),422,'Invalid inventory item.');
                $rate=(float)($line['gst_rate']??0); $base=round((float)$line['quantity']*(float)$line['unit_rate'],2); $taxLine=round($base*$rate/100,2);
                $subtotal+=$base;$tax+=$taxLine;$prepared[]=$line+['gst_rate'=>$rate,'tax_amount'=>$taxLine,'line_total'=>$base+$taxLine];
            }
            $id=DB::table('finance_purchase_orders')->insertGetId(['institution_id'=>$t,'po_number'=>$this->nextNumber($t,'finance_purchase_orders','po_number','PO'),'supplier_id'=>$d['supplier_id'],'requisition_id'=>$d['requisition_id']??null,'order_date'=>$d['order_date'],'expected_date'=>$d['expected_date']??null,'status'=>'submitted','subtotal'=>$subtotal,'tax_total'=>$tax,'grand_total'=>$subtotal+$tax,'created_by'=>$r->user()->id,'created_at'=>now(),'updated_at'=>now()]);
            foreach($prepared as $line) DB::table('finance_purchase_order_lines')->insert($line+['purchase_order_id'=>$id,'created_at'=>now(),'updated_at'=>now()]);
            return $id;
        });
        return response()->json(['purchase_order'=>DB::table('finance_purchase_orders')->find($id)],201);
    }
    public function approvePurchaseOrder(Request $r,int $id) {
        $this->permit($r,'finance.procurement.approve');$t=$this->tenant($r);
        $po=DB::table('finance_purchase_orders')->where('institution_id',$t)->where('id',$id)->first();
        abort_unless($po && $po->status==='submitted',404,'Submitted purchase order not found.');
        abort_if((int)$po->created_by===(int)$r->user()->id,422,'Maker cannot approve own purchase order.');
        DB::table('finance_purchase_orders')->where('id',$id)->update(['status'=>'approved','approved_by'=>$r->user()->id,'approved_at'=>now(),'updated_at'=>now()]);
        return response()->json(['message'=>'Purchase order approved.']);
    }
    public function receiveGoods(Request $r,int $id) {
        $this->permit($r,'finance.inventory.receive');$t=$this->tenant($r);
        $d=$r->validate(['warehouse_id'=>'required|integer','received_date'=>'required|date','lines'=>'required|array|min:1','lines.*.purchase_order_line_id'=>'required|integer','lines.*.quantity_received'=>'required|numeric|min:0.001']);
        abort_unless(DB::table('finance_warehouses')->where('id',$d['warehouse_id'])->where('institution_id',$t)->exists(),422,'Invalid warehouse.');
        $grn=DB::transaction(function() use($d,$id,$t,$r) {
            $po=DB::table('finance_purchase_orders')->where('id',$id)->where('institution_id',$t)->lockForUpdate()->first();
            abort_unless($po && in_array($po->status,['approved','partially_received'],true),422,'Only approved purchase orders can be received.');
            $grnId=DB::table('finance_goods_receipts')->insertGetId(['institution_id'=>$t,'grn_number'=>$this->nextNumber($t,'finance_goods_receipts','grn_number','GRN'),'purchase_order_id'=>$id,'warehouse_id'=>$d['warehouse_id'],'received_date'=>$d['received_date'],'received_by'=>$r->user()->id,'status'=>'posted','created_at'=>now(),'updated_at'=>now()]);
            foreach($d['lines'] as $line) {
                $pol=DB::table('finance_purchase_order_lines')->where('id',$line['purchase_order_line_id'])->where('purchase_order_id',$id)->lockForUpdate()->first();
                abort_unless($pol,422,'Purchase order line not found.');
                $already=(float)DB::table('finance_goods_receipt_lines')->where('purchase_order_line_id',$pol->id)->sum('quantity_received');
                abort_if($already+(float)$line['quantity_received']>(float)$pol->quantity+0.0001,422,'Received quantity exceeds ordered quantity.');
                DB::table('finance_goods_receipt_lines')->insert($line+['goods_receipt_id'=>$grnId,'item_id'=>$pol->item_id,'created_at'=>now(),'updated_at'=>now()]);
                $stock=DB::table('finance_stock_balances')->where(['institution_id'=>$t,'warehouse_id'=>$d['warehouse_id'],'item_id'=>$pol->item_id])->lockForUpdate()->first();
                if ($stock) DB::table('finance_stock_balances')->where('id',$stock->id)->update(['quantity'=>(float)$stock->quantity+(float)$line['quantity_received'],'updated_at'=>now()]);
                else DB::table('finance_stock_balances')->insert(['institution_id'=>$t,'warehouse_id'=>$d['warehouse_id'],'item_id'=>$pol->item_id,'quantity'=>$line['quantity_received'],'created_at'=>now(),'updated_at'=>now()]);
                DB::table('finance_stock_movements')->insert(['institution_id'=>$t,'warehouse_id'=>$d['warehouse_id'],'item_id'=>$pol->item_id,'movement_type'=>'in','quantity'=>$line['quantity_received'],'source_type'=>'goods_receipt','source_id'=>$grnId,'created_by'=>$r->user()->id,'created_at'=>now(),'updated_at'=>now()]);
            }
            $ordered=DB::table('finance_purchase_order_lines')->where('purchase_order_id',$id)->sum('quantity');
            $received=DB::table('finance_goods_receipt_lines')->whereIn('purchase_order_line_id',DB::table('finance_purchase_order_lines')->select('id')->where('purchase_order_id',$id))->sum('quantity_received');
            DB::table('finance_purchase_orders')->where('id',$id)->update(['status'=>$received >= $ordered ? 'received' : 'partially_received','updated_at'=>now()]);
            return $grnId;
        });
        return response()->json(['goods_receipt'=>DB::table('finance_goods_receipts')->find($grn)],201);
    }
    public function stock(Request $r) {
        $this->permit($r,'finance.inventory.view');$t=$this->tenant($r);
        return response()->json(['stock'=>DB::table('finance_stock_balances as b')->join('finance_inventory_items as i','i.id','=','b.item_id')->join('finance_warehouses as w','w.id','=','b.warehouse_id')->where('b.institution_id',$t)->select('b.*','i.sku','i.name as item_name','i.unit','i.reorder_level','w.name as warehouse_name')->orderBy('i.name')->get()]);
    }
    public function stockAdjustment(Request $r) {
        $this->permit($r,'finance.inventory.adjust');$t=$this->tenant($r);
        $d=$r->validate(['warehouse_id'=>'required|integer','item_id'=>'required|integer','quantity'=>'required|numeric|not_in:0','reason'=>'required|string|max:500']);
        abort_unless(DB::table('finance_warehouses')->where('id',$d['warehouse_id'])->where('institution_id',$t)->exists() && DB::table('finance_inventory_items')->where('id',$d['item_id'])->where('institution_id',$t)->exists(),422,'Invalid warehouse or item.');
        DB::transaction(function() use($d,$t,$r) {
            $balance=DB::table('finance_stock_balances')->where(['institution_id'=>$t,'warehouse_id'=>$d['warehouse_id'],'item_id'=>$d['item_id']])->lockForUpdate()->first();
            $current=(float)($balance->quantity??0);$next=$current+(float)$d['quantity'];
            abort_if($next<0,422,'Stock cannot become negative.');
            DB::table('finance_stock_balances')->updateOrInsert(['institution_id'=>$t,'warehouse_id'=>$d['warehouse_id'],'item_id'=>$d['item_id']],['quantity'=>$next,'created_at'=>now(),'updated_at'=>now()]);
            DB::table('finance_stock_movements')->insert(['institution_id'=>$t,'warehouse_id'=>$d['warehouse_id'],'item_id'=>$d['item_id'],'movement_type'=>$d['quantity']>0?'adjustment_in':'adjustment_out','quantity'=>abs($d['quantity']),'source_type'=>'manual_adjustment','source_id'=>0,'created_by'=>$r->user()->id,'created_at'=>now(),'updated_at'=>now()]);
        });
        return response()->json(['message'=>'Stock adjusted.']);
    }
    public function gstDocuments(Request $r) {
        $this->permit($r,'finance.gst.view');$t=$this->tenant($r);
        $q=DB::table('finance_gst_documents')->where('institution_id',$t);
        if($r->filled('from')) $q->whereDate('document_date','>=',$r->input('from'));
        if($r->filled('to')) $q->whereDate('document_date','<=',$r->input('to'));
        if($r->filled('document_type')) $q->where('document_type',$r->input('document_type'));
        return response()->json(['documents'=>$q->orderByDesc('document_date')->get()]);
    }
    public function storeGstDocument(Request $r) {
        $this->permit($r,'finance.gst.manage');$t=$this->tenant($r);
        $d=$r->validate(['document_number'=>['required','string','max:60',Rule::unique('finance_gst_documents')->where('institution_id',$t)],'document_type'=>['required',Rule::in(['purchase','sales','credit_note','debit_note'])],'document_date'=>'required|date','counterparty_name'=>'required|string|max:180','counterparty_gstin'=>'nullable|string|size:15','place_of_supply'=>'nullable|string|max:80','taxable_value'=>'required|numeric|min:0','cgst'=>'nullable|numeric|min:0','sgst'=>'nullable|numeric|min:0','igst'=>'nullable|numeric|min:0','source_purchase_order_id'=>'nullable|integer']);
        if(!empty($d['source_purchase_order_id'])) abort_unless(DB::table('finance_purchase_orders')->where('id',$d['source_purchase_order_id'])->where('institution_id',$t)->exists(),422,'Invalid purchase order.');
        $cg=(float)($d['cgst']??0);$sg=(float)($d['sgst']??0);$ig=(float)($d['igst']??0);
        $id=DB::table('finance_gst_documents')->insertGetId($d+['institution_id'=>$t,'cgst'=>$cg,'sgst'=>$sg,'igst'=>$ig,'total_value'=>(float)$d['taxable_value']+$cg+$sg+$ig,'created_by'=>$r->user()->id,'status'=>'filed','created_at'=>now(),'updated_at'=>now()]);
        return response()->json(['document'=>DB::table('finance_gst_documents')->find($id)],201);
    }
    public function gstSummary(Request $r) {
        $this->permit($r,'finance.gst.view');$t=$this->tenant($r);
        $q=DB::table('finance_gst_documents')->where('institution_id',$t);
        if($r->filled('from')) $q->whereDate('document_date','>=',$r->input('from'));
        if($r->filled('to')) $q->whereDate('document_date','<=',$r->input('to'));
        $rows=$q->get();
        return response()->json(['summary'=>['documents'=>$rows->count(),'taxable_value'=>(float)$rows->sum('taxable_value'),'cgst'=>(float)$rows->sum('cgst'),'sgst'=>(float)$rows->sum('sgst'),'igst'=>(float)$rows->sum('igst'),'input_tax'=>(float)$rows->where('document_type','purchase')->sum(fn($x)=>(float)$x->cgst+(float)$x->sgst+(float)$x->igst),'output_tax'=>(float)$rows->where('document_type','sales')->sum(fn($x)=>(float)$x->cgst+(float)$x->sgst+(float)$x->igst)],'documents'=>$rows]);
    }

    public function stockIssue(Request $r) {
        $this->permit($r,'finance.inventory.adjust');$t=$this->tenant($r);
        $d=$r->validate(['warehouse_id'=>'required|integer','item_id'=>'required|integer','quantity'=>'required|numeric|gt:0','department'=>'nullable|string|max:120','reason'=>'required|string|max:500']);
        abort_unless(DB::table('finance_warehouses')->where('id',$d['warehouse_id'])->where('institution_id',$t)->exists() && DB::table('finance_inventory_items')->where('id',$d['item_id'])->where('institution_id',$t)->exists(),422,'Invalid warehouse or item.');
        DB::transaction(function() use($d,$t,$r) {
            $balance=DB::table('finance_stock_balances')->where(['institution_id'=>$t,'warehouse_id'=>$d['warehouse_id'],'item_id'=>$d['item_id']])->lockForUpdate()->first();
            $current=(float)($balance->quantity??0);$next=$current-(float)$d['quantity'];
            abort_if($next<0,422,'Insufficient stock for issue.');
            DB::table('finance_stock_balances')->updateOrInsert(['institution_id'=>$t,'warehouse_id'=>$d['warehouse_id'],'item_id'=>$d['item_id']],['quantity'=>$next,'created_at'=>now(),'updated_at'=>now()]);
            DB::table('finance_stock_movements')->insert(['institution_id'=>$t,'warehouse_id'=>$d['warehouse_id'],'item_id'=>$d['item_id'],'movement_type'=>'issue_out','quantity'=>$d['quantity'],'source_type'=>'stock_issue','source_id'=>0,'created_by'=>$r->user()->id,'created_at'=>now(),'updated_at'=>now()]);
        });
        return response()->json(['message'=>'Stock issued.']);
    }

    public function stockReturn(Request $r) {
        $this->permit($r,'finance.inventory.adjust');$t=$this->tenant($r);
        $d=$r->validate(['warehouse_id'=>'required|integer','item_id'=>'required|integer','quantity'=>'required|numeric|gt:0','reason'=>'required|string|max:500']);
        abort_unless(DB::table('finance_warehouses')->where('id',$d['warehouse_id'])->where('institution_id',$t)->exists() && DB::table('finance_inventory_items')->where('id',$d['item_id'])->where('institution_id',$t)->exists(),422,'Invalid warehouse or item.');
        DB::transaction(function() use($d,$t,$r) {
            $balance=DB::table('finance_stock_balances')->where(['institution_id'=>$t,'warehouse_id'=>$d['warehouse_id'],'item_id'=>$d['item_id']])->lockForUpdate()->first();
            $next=(float)($balance->quantity??0)+(float)$d['quantity'];
            DB::table('finance_stock_balances')->updateOrInsert(['institution_id'=>$t,'warehouse_id'=>$d['warehouse_id'],'item_id'=>$d['item_id']],['quantity'=>$next,'created_at'=>now(),'updated_at'=>now()]);
            DB::table('finance_stock_movements')->insert(['institution_id'=>$t,'warehouse_id'=>$d['warehouse_id'],'item_id'=>$d['item_id'],'movement_type'=>'return_in','quantity'=>$d['quantity'],'source_type'=>'stock_return','source_id'=>0,'created_by'=>$r->user()->id,'created_at'=>now(),'updated_at'=>now()]);
        });
        return response()->json(['message'=>'Stock returned to warehouse.']);
    }

    public function stockTransfer(Request $r) {
        $this->permit($r,'finance.inventory.adjust');$t=$this->tenant($r);
        $d=$r->validate(['from_warehouse_id'=>'required|integer','to_warehouse_id'=>'required|integer|different:from_warehouse_id','item_id'=>'required|integer','quantity'=>'required|numeric|gt:0']);
        abort_unless(DB::table('finance_warehouses')->where('id',$d['from_warehouse_id'])->where('institution_id',$t)->exists() && DB::table('finance_warehouses')->where('id',$d['to_warehouse_id'])->where('institution_id',$t)->exists() && DB::table('finance_inventory_items')->where('id',$d['item_id'])->where('institution_id',$t)->exists(),422,'Invalid warehouse or item.');
        DB::transaction(function() use($d,$t,$r) {
            $from=DB::table('finance_stock_balances')->where(['institution_id'=>$t,'warehouse_id'=>$d['from_warehouse_id'],'item_id'=>$d['item_id']])->lockForUpdate()->first();
            $fromNext=(float)($from->quantity??0)-(float)$d['quantity'];
            abort_if($fromNext<0,422,'Insufficient stock in source warehouse.');
            $to=DB::table('finance_stock_balances')->where(['institution_id'=>$t,'warehouse_id'=>$d['to_warehouse_id'],'item_id'=>$d['item_id']])->lockForUpdate()->first();
            $toNext=(float)($to->quantity??0)+(float)$d['quantity'];
            DB::table('finance_stock_balances')->updateOrInsert(['institution_id'=>$t,'warehouse_id'=>$d['from_warehouse_id'],'item_id'=>$d['item_id']],['quantity'=>$fromNext,'created_at'=>now(),'updated_at'=>now()]);
            DB::table('finance_stock_balances')->updateOrInsert(['institution_id'=>$t,'warehouse_id'=>$d['to_warehouse_id'],'item_id'=>$d['item_id']],['quantity'=>$toNext,'created_at'=>now(),'updated_at'=>now()]);
            DB::table('finance_stock_movements')->insert([
                ['institution_id'=>$t,'warehouse_id'=>$d['from_warehouse_id'],'item_id'=>$d['item_id'],'movement_type'=>'transfer_out','quantity'=>$d['quantity'],'source_type'=>'stock_transfer','source_id'=>$d['to_warehouse_id'],'created_by'=>$r->user()->id,'created_at'=>now(),'updated_at'=>now()],
                ['institution_id'=>$t,'warehouse_id'=>$d['to_warehouse_id'],'item_id'=>$d['item_id'],'movement_type'=>'transfer_in','quantity'=>$d['quantity'],'source_type'=>'stock_transfer','source_id'=>$d['from_warehouse_id'],'created_by'=>$r->user()->id,'created_at'=>now(),'updated_at'=>now()],
            ]);
        });
        return response()->json(['message'=>'Stock transferred between warehouses.']);
    }

    public function reorderAlerts(Request $r) {
        $this->permit($r,'finance.inventory.view');$t=$this->tenant($r);
        $alerts=DB::table('finance_stock_balances as b')
            ->join('finance_inventory_items as i','i.id','=','b.item_id')
            ->join('finance_warehouses as w','w.id','=','b.warehouse_id')
            ->where('b.institution_id',$t)
            ->whereColumn('b.quantity','<=','i.reorder_level')
            ->select('b.id','i.sku','i.name as item_name','i.unit','i.reorder_level','b.quantity','w.name as warehouse_name')
            ->orderBy('b.quantity')
            ->get();
        return response()->json(['reorder_alerts'=>$alerts]);
    }

    public function gstReturns(Request $r) {
        $this->permit($r,'finance.gst.view');$t=$this->tenant($r);
        $q=DB::table('finance_gst_documents')->where('institution_id',$t);
        if($r->filled('from')) $q->whereDate('document_date','>=',$r->input('from'));
        if($r->filled('to')) $q->whereDate('document_date','<=',$r->input('to'));
        $docs=$q->get();
        $outward=$docs->where('document_type','sales');
        $inward=$docs->where('document_type','purchase');
        $outputTax=round((float)$outward->sum(fn($x)=>(float)$x->cgst+(float)$x->sgst+(float)$x->igst),2);
        $inputTax=round((float)$inward->sum(fn($x)=>(float)$x->cgst+(float)$x->sgst+(float)$x->igst),2);
        return response()->json([
            'gstr1_outward'=>['count'=>$outward->count(),'taxable_value'=>round((float)$outward->sum('taxable_value'),2),'tax_amount'=>$outputTax],
            'gstr2b_inward_itc'=>['count'=>$inward->count(),'taxable_value'=>round((float)$inward->sum('taxable_value'),2),'itc_available'=>$inputTax],
            'gstr3b_summary'=>['output_tax'=>$outputTax,'input_tax_credit'=>$inputTax,'net_tax_payable'=>round(max(0,$outputTax-$inputTax),2),'excess_itc'=>round(max(0,$inputTax-$outputTax),2)],
            'einvoice_ready_count'=>$outward->whereNotNull('counterparty_gstin')->count(),
        ]);
    }
}

<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        if (!Schema::hasTable('finance_suppliers')) {
            Schema::create('finance_suppliers', function (Blueprint $table) {
                $table->id(); $table->unsignedBigInteger('institution_id')->index();
                $table->string('code', 40); $table->string('name', 180);
                $table->string('gstin', 15)->nullable(); $table->string('email')->nullable();
                $table->string('phone', 30)->nullable(); $table->text('address')->nullable();
                $table->string('status', 20)->default('active'); $table->timestamps();
                $table->unique(['institution_id','code'], 'fsup_inst_code_uq');
            });
        }
        if (!Schema::hasTable('finance_inventory_items')) {
            Schema::create('finance_inventory_items', function (Blueprint $table) {
                $table->id(); $table->unsignedBigInteger('institution_id')->index();
                $table->string('sku', 60); $table->string('name', 180);
                $table->string('unit', 20)->default('unit'); $table->decimal('reorder_level',14,3)->default(0);
                $table->decimal('default_rate',14,2)->default(0); $table->decimal('gst_rate',5,2)->default(0);
                $table->string('hsn_sac', 20)->nullable(); $table->string('status',20)->default('active');
                $table->timestamps(); $table->unique(['institution_id','sku'], 'fii_inst_sku_uq');
            });
        }
        if (!Schema::hasTable('finance_warehouses')) {
            Schema::create('finance_warehouses', function (Blueprint $table) {
                $table->id(); $table->unsignedBigInteger('institution_id')->index();
                $table->string('code',40); $table->string('name',150); $table->string('location')->nullable();
                $table->string('status',20)->default('active'); $table->timestamps();
                $table->unique(['institution_id','code'], 'fwh_inst_code_uq');
            });
        }
        if (!Schema::hasTable('finance_purchase_requisitions')) {
            Schema::create('finance_purchase_requisitions', function (Blueprint $table) {
                $table->id(); $table->unsignedBigInteger('institution_id')->index();
                $table->string('requisition_number',40); $table->unsignedBigInteger('requested_by');
                $table->string('department')->nullable(); $table->date('required_by')->nullable();
                $table->text('purpose'); $table->string('status',30)->default('draft');
                $table->unsignedBigInteger('approved_by')->nullable(); $table->timestamp('approved_at')->nullable();
                $table->timestamps(); $table->unique(['institution_id','requisition_number'], 'fpr_inst_req_no_uq');
            });
        }
        if (!Schema::hasTable('finance_purchase_requisition_lines')) {
            Schema::create('finance_purchase_requisition_lines', function (Blueprint $table) {
                $table->id(); $table->unsignedBigInteger('requisition_id')->index();
                $table->unsignedBigInteger('item_id'); $table->decimal('quantity',14,3);
                $table->decimal('estimated_rate',14,2); $table->timestamps();
            });
        }
        if (!Schema::hasTable('finance_purchase_orders')) {
            Schema::create('finance_purchase_orders', function (Blueprint $table) {
                $table->id(); $table->unsignedBigInteger('institution_id')->index();
                $table->string('po_number',40); $table->unsignedBigInteger('supplier_id');
                $table->unsignedBigInteger('requisition_id')->nullable(); $table->date('order_date');
                $table->date('expected_date')->nullable(); $table->string('status',30)->default('draft');
                $table->decimal('subtotal',14,2)->default(0); $table->decimal('tax_total',14,2)->default(0);
                $table->decimal('grand_total',14,2)->default(0); $table->unsignedBigInteger('created_by');
                $table->unsignedBigInteger('approved_by')->nullable(); $table->timestamp('approved_at')->nullable();
                $table->timestamps(); $table->unique(['institution_id','po_number'], 'fpo_inst_po_no_uq');
            });
        }
        if (!Schema::hasTable('finance_purchase_order_lines')) {
            Schema::create('finance_purchase_order_lines', function (Blueprint $table) {
                $table->id(); $table->unsignedBigInteger('purchase_order_id')->index();
                $table->unsignedBigInteger('item_id'); $table->decimal('quantity',14,3);
                $table->decimal('unit_rate',14,2); $table->decimal('gst_rate',5,2)->default(0);
                $table->decimal('tax_amount',14,2)->default(0); $table->decimal('line_total',14,2);
                $table->timestamps();
            });
        }
        if (!Schema::hasTable('finance_goods_receipts')) {
            Schema::create('finance_goods_receipts', function (Blueprint $table) {
                $table->id(); $table->unsignedBigInteger('institution_id')->index();
                $table->string('grn_number',40); $table->unsignedBigInteger('purchase_order_id');
                $table->unsignedBigInteger('warehouse_id'); $table->date('received_date');
                $table->unsignedBigInteger('received_by'); $table->string('status',20)->default('posted');
                $table->timestamps(); $table->unique(['institution_id','grn_number'], 'fgr_inst_grn_no_uq');
            });
        }
        if (!Schema::hasTable('finance_goods_receipt_lines')) {
            Schema::create('finance_goods_receipt_lines', function (Blueprint $table) {
                $table->id(); $table->unsignedBigInteger('goods_receipt_id')->index();
                $table->unsignedBigInteger('purchase_order_line_id'); $table->unsignedBigInteger('item_id');
                $table->decimal('quantity_received',14,3); $table->timestamps();
            });
        }
        if (!Schema::hasTable('finance_stock_balances')) {
            Schema::create('finance_stock_balances', function (Blueprint $table) {
                $table->id(); $table->unsignedBigInteger('institution_id')->index();
                $table->unsignedBigInteger('warehouse_id'); $table->unsignedBigInteger('item_id');
                $table->decimal('quantity',14,3)->default(0); $table->timestamps();
                $table->unique(['institution_id','warehouse_id','item_id'],'fsb_tenant_wh_item_uq');
            });
        }
        if (!Schema::hasTable('finance_stock_movements')) {
            Schema::create('finance_stock_movements', function (Blueprint $table) {
                $table->id(); $table->unsignedBigInteger('institution_id')->index();
                $table->unsignedBigInteger('warehouse_id'); $table->unsignedBigInteger('item_id');
                $table->string('movement_type',20); $table->decimal('quantity',14,3);
                $table->string('source_type',40); $table->unsignedBigInteger('source_id');
                $table->unsignedBigInteger('created_by'); $table->timestamps();
                $table->index(['institution_id','item_id','created_at'],'fsm_tenant_item_date_idx');
            });
        }
        if (!Schema::hasTable('finance_gst_documents')) {
            Schema::create('finance_gst_documents', function (Blueprint $table) {
                $table->id(); $table->unsignedBigInteger('institution_id')->index();
                $table->string('document_number',60); $table->string('document_type',20);
                $table->date('document_date'); $table->string('counterparty_name',180);
                $table->string('counterparty_gstin',15)->nullable(); $table->string('place_of_supply',80)->nullable();
                $table->decimal('taxable_value',14,2)->default(0); $table->decimal('cgst',14,2)->default(0);
                $table->decimal('sgst',14,2)->default(0); $table->decimal('igst',14,2)->default(0);
                $table->decimal('total_value',14,2)->default(0); $table->string('status',20)->default('draft');
                $table->unsignedBigInteger('source_purchase_order_id')->nullable();
                $table->unsignedBigInteger('created_by'); $table->timestamps();
                $table->unique(['institution_id','document_number'], 'fgd_inst_doc_no_uq');
                $table->index(['institution_id','document_date','document_type'],'fgd_tenant_date_type_idx');
            });
        }
    }

    public function down(): void
    {
        foreach (['finance_gst_documents','finance_stock_movements','finance_stock_balances','finance_goods_receipt_lines','finance_goods_receipts','finance_purchase_order_lines','finance_purchase_orders','finance_purchase_requisition_lines','finance_purchase_requisitions','finance_warehouses','finance_inventory_items','finance_suppliers'] as $table) Schema::dropIfExists($table);
    }
};

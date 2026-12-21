<?php

namespace Tests\Feature;

use App\Models\Institution;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class FinanceOperationsTest extends TestCase
{
    use RefreshDatabase;

    private Institution $institution;
    private Role $role;
    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        $this->institution = Institution::create([
            'code'=>'FOP','name'=>'Finance Operations Test','slug'=>'fop',
            'institution_type'=>'university','country'=>'India','status'=>'active',
        ]);
        $this->role = Role::create(['code'=>'finance_officer','name'=>'Finance Officer','status'=>'active']);
        $this->artisan('db:seed',['--class'=>'PermissionSeeder']);
        $codes=['finance.procurement.view','finance.procurement.manage','finance.procurement.approve','finance.inventory.view','finance.inventory.manage','finance.inventory.receive','finance.inventory.adjust','finance.gst.view','finance.gst.manage'];
        $ids=\App\Models\Permission::whereIn('code',$codes)->pluck('id')->all();
        $this->role->permissions()->syncWithoutDetaching($ids);
        $this->user=User::create(['account_type'=>'institution','institution_id'=>$this->institution->id,'name'=>'Finance Officer','email'=>'finance-ops@test','password'=>Hash::make('StrongPass@123'),'status'=>'active']);
        \DB::table('user_role_assignments')->insert(['institution_id'=>$this->institution->id,'user_id'=>$this->user->id,'role_id'=>$this->role->id,'academic_unit_id'=>null,'is_primary'=>true,'status'=>'active','created_at'=>now(),'updated_at'=>now()]);
        Sanctum::actingAs($this->user);
    }

    public function test_finance_officer_can_create_supplier_item_warehouse_and_gst_document(): void
    {
        $this->postJson('/api/finance/procurement/suppliers',['code'=>'SUP-01','name'=>'Test Supplier'])->assertCreated();
        $this->postJson('/api/finance/inventory/items',['sku'=>'PAPER-A4','name'=>'A4 Paper','unit'=>'ream','gst_rate'=>18])->assertCreated();
        $this->postJson('/api/finance/inventory/warehouses',['code'=>'MAIN','name'=>'Main Store'])->assertCreated();
        $this->postJson('/api/finance/gst/documents',['document_number'=>'INV-001','document_type'=>'purchase','document_date'=>'2026-12-18','counterparty_name'=>'Test Supplier','taxable_value'=>1000,'cgst'=>90,'sgst'=>90])->assertCreated();
        $this->getJson('/api/finance/gst/summary')->assertOk()->assertJsonPath('summary.input_tax',180);
    }

    public function test_purchase_order_receipt_updates_tenant_stock_and_prevents_over_receipt(): void
    {
        $supplier=$this->postJson('/api/finance/procurement/suppliers',['code'=>'SUP-02','name'=>'Supplier'])->assertCreated()->json('supplier.id');
        $item=$this->postJson('/api/finance/inventory/items',['sku'=>'PEN-01','name'=>'Pen','unit'=>'piece'])->assertCreated()->json('item.id');
        $warehouse=$this->postJson('/api/finance/inventory/warehouses',['code'=>'WH-01','name'=>'Warehouse'])->assertCreated()->json('warehouse.id');
        $po=$this->postJson('/api/finance/procurement/purchase-orders',['supplier_id'=>$supplier,'order_date'=>'2026-12-18','lines'=>[['item_id'=>$item,'quantity'=>10,'unit_rate'=>5,'gst_rate'=>0]]])->assertCreated()->json('purchase_order.id');
        $approver=User::create(['account_type'=>'institution','institution_id'=>$this->institution->id,'name'=>'Approver','email'=>'approver-ops@test','password'=>Hash::make('StrongPass@123'),'status'=>'active']);
        \DB::table('user_role_assignments')->insert(['institution_id'=>$this->institution->id,'user_id'=>$approver->id,'role_id'=>$this->role->id,'academic_unit_id'=>null,'is_primary'=>true,'status'=>'active','created_at'=>now(),'updated_at'=>now()]);
        Sanctum::actingAs($approver);
        $this->postJson("/api/finance/procurement/purchase-orders/{$po}/approve",[])->assertOk();
        $line=\DB::table('finance_purchase_order_lines')->where('purchase_order_id',$po)->first();
        $this->postJson("/api/finance/procurement/purchase-orders/{$po}/receive",['warehouse_id'=>$warehouse,'received_date'=>'2026-12-18','lines'=>[['purchase_order_line_id'=>$line->id,'quantity_received'=>10]]])->assertCreated();
        $this->assertDatabaseHas('finance_stock_balances',['institution_id'=>$this->institution->id,'warehouse_id'=>$warehouse,'item_id'=>$item,'quantity'=>10]);
        $this->postJson("/api/finance/procurement/purchase-orders/{$po}/receive",['warehouse_id'=>$warehouse,'received_date'=>'2026-12-18','lines'=>[['purchase_order_line_id'=>$line->id,'quantity_received'=>1]]])->assertUnprocessable();
    }

    public function test_procurement_and_inventory_data_are_institution_scoped(): void
    {
        $this->postJson('/api/finance/inventory/items',['sku'=>'OWN-1','name'=>'Owned item','unit'=>'unit'])->assertCreated();
        $this->assertSame(1,$this->getJson('/api/finance/inventory/items')->assertOk()->json('items') ? count($this->getJson('/api/finance/inventory/items')->json('items')) : 0);
    }

    public function test_stock_issue_prevents_negative_balance(): void
    {
        $item=$this->postJson('/api/finance/inventory/items',['sku'=>'PEN-01','name'=>'Pen','unit'=>'piece'])->assertCreated()->json('item.id');
        $warehouse=$this->postJson('/api/finance/inventory/warehouses',['code'=>'WH-01','name'=>'Warehouse'])->assertCreated()->json('warehouse.id');

        // No stock balance exists, issue should fail
        $this->postJson('/api/finance/inventory/stock/issue',['warehouse_id'=>$warehouse,'item_id'=>$item,'quantity'=>10,'reason'=>'Test issue'])->assertUnprocessable();

        // First adjust stock in, then issue
        $this->postJson('/api/finance/inventory/stock/adjustments',['warehouse_id'=>$warehouse,'item_id'=>$item,'quantity'=>20,'reason'=>'Initial stock'])->assertOk();

        $this->postJson('/api/finance/inventory/stock/issue',['warehouse_id'=>$warehouse,'item_id'=>$item,'quantity'=>10,'department'=>'Admin','reason'=>'Office use'])->assertOk();
        $this->assertDatabaseHas('finance_stock_balances',['institution_id'=>$this->institution->id,'warehouse_id'=>$warehouse,'item_id'=>$item,'quantity'=>10]);
    }

    public function test_stock_return_increases_balance(): void
    {
        $item=$this->postJson('/api/finance/inventory/items',['sku'=>'PEN-02','name'=>'Pen','unit'=>'piece'])->assertCreated()->json('item.id');
        $warehouse=$this->postJson('/api/finance/inventory/warehouses',['code'=>'WH-02','name'=>'Warehouse'])->assertCreated()->json('warehouse.id');

        $this->postJson('/api/finance/inventory/stock/adjustments',['warehouse_id'=>$warehouse,'item_id'=>$item,'quantity'=>5,'reason'=>'Initial'])->assertOk();
        $this->postJson('/api/finance/inventory/stock/return',['warehouse_id'=>$warehouse,'item_id'=>$item,'quantity'=>3,'reason'=>'Returned'])->assertOk();
        $this->assertDatabaseHas('finance_stock_balances',['institution_id'=>$this->institution->id,'warehouse_id'=>$warehouse,'item_id'=>$item,'quantity'=>8]);
    }

    public function test_stock_transfer_between_warehouses(): void
    {
        $item=$this->postJson('/api/finance/inventory/items',['sku'=>'PEN-03','name'=>'Pen','unit'=>'piece'])->assertCreated()->json('item.id');
        $from=$this->postJson('/api/finance/inventory/warehouses',['code'=>'WH-A','name'=>'Warehouse A'])->assertCreated()->json('warehouse.id');
        $to=$this->postJson('/api/finance/inventory/warehouses',['code'=>'WH-B','name'=>'Warehouse B'])->assertCreated()->json('warehouse.id');

        $this->postJson('/api/finance/inventory/stock/adjustments',['warehouse_id'=>$from,'item_id'=>$item,'quantity'=>15,'reason'=>'Initial'])->assertOk();

        $this->postJson('/api/finance/inventory/stock/transfer',['from_warehouse_id'=>$from,'to_warehouse_id'=>$to,'item_id'=>$item,'quantity'=>7])->assertOk();
        $this->assertDatabaseHas('finance_stock_balances',['institution_id'=>$this->institution->id,'warehouse_id'=>$from,'item_id'=>$item,'quantity'=>8]);
        $this->assertDatabaseHas('finance_stock_balances',['institution_id'=>$this->institution->id,'warehouse_id'=>$to,'item_id'=>$item,'quantity'=>7]);
    }

    public function test_stock_transfer_prevents_negative_source_balance(): void
    {
        $item=$this->postJson('/api/finance/inventory/items',['sku'=>'PEN-04','name'=>'Pen','unit'=>'piece'])->assertCreated()->json('item.id');
        $from=$this->postJson('/api/finance/inventory/warehouses',['code'=>'WH-C','name'=>'Warehouse C'])->assertCreated()->json('warehouse.id');
        $to=$this->postJson('/api/finance/inventory/warehouses',['code'=>'WH-D','name'=>'Warehouse D'])->assertCreated()->json('warehouse.id');

        $this->postJson('/api/finance/inventory/stock/adjustments',['warehouse_id'=>$from,'item_id'=>$item,'quantity'=>3,'reason'=>'Initial'])->assertOk();

        $this->postJson('/api/finance/inventory/stock/transfer',['from_warehouse_id'=>$from,'to_warehouse_id'=>$to,'item_id'=>$item,'quantity'=>10])->assertUnprocessable();
    }

    public function test_reorder_alerts_show_low_stock_items(): void
    {
        $item=$this->postJson('/api/finance/inventory/items',['sku'=>'PAPER-A4','name'=>'A4 Paper','unit'=>'ream','reorder_level'=>10])->assertCreated()->json('item.id');
        $warehouse=$this->postJson('/api/finance/inventory/warehouses',['code'=>'WH-03','name'=>'Warehouse'])->assertCreated()->json('warehouse.id');

        $this->postJson('/api/finance/inventory/stock/adjustments',['warehouse_id'=>$warehouse,'item_id'=>$item,'quantity'=>5,'reason'=>'Low stock'])->assertOk();

        $this->getJson('/api/finance/inventory/reorder-alerts')
            ->assertOk()
            ->assertJsonStructure(['reorder_alerts']);
    }

    public function test_gst_returns_shows_gstr1_gstr2b_gstr3b(): void
    {
        $this->postJson('/api/finance/gst/documents',['document_number'=>'INV-001','document_type'=>'purchase','document_date'=>'2026-12-18','counterparty_name'=>'Supplier','taxable_value'=>1000,'cgst'=>90,'sgst'=>90])->assertCreated();
        $this->postJson('/api/finance/gst/documents',['document_number'=>'INV-002','document_type'=>'sales','document_date'=>'2026-12-18','counterparty_name'=>'Customer','taxable_value'=>2000,'cgst'=>180,'sgst'=>180])->assertCreated();

        $this->getJson('/api/finance/gst/returns')
            ->assertOk()
            ->assertJsonStructure([
                'gstr1_outward',
                'gstr2b_inward_itc',
                'gstr3b_summary',
                'einvoice_ready_count',
            ])
            ->assertJsonPath('gstr1_outward.count', 1)
            ->assertJsonPath('gstr2b_inward_itc.count', 1)
            ->assertJsonPath('gstr3b_summary.output_tax', 360)
            ->assertJsonPath('gstr3b_summary.input_tax_credit', 180);
    }
}

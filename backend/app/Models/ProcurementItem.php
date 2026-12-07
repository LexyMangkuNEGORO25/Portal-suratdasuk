<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ProcurementItem extends Model
{
    use HasFactory;

    protected $table = 'procurement_items';

    protected $fillable = [
        'procurement_id',
        'inventory_item_id',
        'item_name',
        'specification',
        'quantity',
        'unit',
        'estimated_price',
        'actual_price',
    ];

    protected function casts(): array
    {
        return [
            'quantity' => 'integer',
            'estimated_price' => 'decimal:2',
            'actual_price' => 'decimal:2',
        ];
    }

    public function procurement(): BelongsTo
    {
        return $this->belongsTo(Procurement::class, 'procurement_id');
    }

    public function inventoryItem(): BelongsTo
    {
        return $this->belongsTo(InventoryItem::class, 'inventory_item_id');
    }
}

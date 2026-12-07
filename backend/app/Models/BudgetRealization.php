<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class BudgetRealization extends Model
{
    use HasFactory;

    protected $table = 'budget_realizations';

    protected $fillable = [
        'budget_id',
        'transaction_id',
        'verified_by',
        'realization_amount',
        'realization_date',
        'notes',
        'status',
    ];

    protected function casts(): array
    {
        return [
            'realization_amount' => 'decimal:2',
            'realization_date' => 'date',
        ];
    }

    public function budget(): BelongsTo
    {
        return $this->belongsTo(Budget::class, 'budget_id');
    }

    public function transaction(): BelongsTo
    {
        return $this->belongsTo(FinancialTransaction::class, 'transaction_id');
    }

    public function verifier(): BelongsTo
    {
        return $this->belongsTo(User::class, 'verified_by');
    }
}

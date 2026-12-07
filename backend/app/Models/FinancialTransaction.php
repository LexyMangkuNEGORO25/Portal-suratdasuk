<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;

class FinancialTransaction extends Model
{
    use HasFactory;

    protected $table = 'financial_transactions';

    protected $fillable = [
        'budget_id',
        'request_id',
        'recorded_by',
        'transaction_number',
        'transaction_type',
        'transaction_date',
        'description',
        'amount',
        'evidence_file',
    ];

    protected function casts(): array
    {
        return [
            'transaction_date' => 'date',
            'amount' => 'decimal:2',
        ];
    }

    public function budget(): BelongsTo
    {
        return $this->belongsTo(Budget::class, 'budget_id');
    }

    public function request(): BelongsTo
    {
        return $this->belongsTo(BudgetRequest::class, 'request_id');
    }

    public function recorder(): BelongsTo
    {
        return $this->belongsTo(User::class, 'recorded_by');
    }

    public function realization(): HasOne
    {
        return $this->hasOne(BudgetRealization::class, 'transaction_id');
    }
}

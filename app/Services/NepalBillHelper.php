<?php

namespace App\Services;

use Illuminate\Support\Carbon;

class NepalBillHelper
{
    /**
     * Bikram Sambat month lengths (Baisakh..Chaitra) anchored at 2077-01-01 BS = 2020-04-13 AD.
     *
     * @var array<int, array<int, int>>
     */
    private const BS_MONTHS = [
        2077 => [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31],
        2078 => [31, 31, 31, 32, 31, 31, 30, 29, 30, 29, 30, 30],
        2079 => [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
        2080 => [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30],
        2081 => [31, 31, 32, 32, 31, 30, 30, 30, 29, 30, 30, 30],
        2082 => [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
        2083 => [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
        2084 => [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31],
        2085 => [31, 31, 31, 32, 31, 31, 29, 30, 30, 29, 30, 30],
        2086 => [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
        2087 => [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30],
        2088 => [31, 31, 32, 32, 31, 30, 30, 30, 29, 30, 29, 31],
        2089 => [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
        2090 => [31, 31, 32, 32, 31, 30, 30, 30, 29, 29, 30, 30],
    ];

    /**
     * Convert an AD Carbon date to Bikram Sambat (YYYY-MM-DD) and Nepal Fiscal Year (e.g. 2083/84).
     *
     * @return array{bs_date: string, fiscal_year: string}
     */
    public static function toBsAndFiscalYear(Carbon $adDate): array
    {
        $anchor = Carbon::create(2020, 4, 13, 0, 0, 0, 'Asia/Kathmandu');
        $target = $adDate->copy()->timezone('Asia/Kathmandu')->startOfDay();
        $days = (int) $anchor->diffInDays($target, false);

        if ($days < 0) {
            return [
                'bs_date' => $target->format('Y-m-d'),
                'fiscal_year' => ($target->year + 57).'/'.substr((string) ($target->year + 58), -2),
            ];
        }

        $bsYear = 2077;
        $bsMonth = 1;
        $bsDay = 1;

        foreach (self::BS_MONTHS as $year => $months) {
            $yearTotal = array_sum($months);
            if ($days >= $yearTotal) {
                $days -= $yearTotal;
                $bsYear = $year + 1;
                continue;
            }
            $bsYear = $year;
            foreach ($months as $idx => $len) {
                if ($days >= $len) {
                    $days -= $len;
                } else {
                    $bsMonth = $idx + 1;
                    $bsDay = $days + 1;
                    break 2;
                }
            }
        }

        // Nepal Fiscal Year begins on Shrawan 1 (BS month 4)
        $fyStart = $bsMonth >= 4 ? $bsYear : $bsYear - 1;
        $fyEnd = substr((string) ($fyStart + 1), -2);

        return [
            'bs_date' => sprintf('%04d-%02d-%02d', $bsYear, $bsMonth, $bsDay),
            'fiscal_year' => "{$fyStart}/{$fyEnd}",
        ];
    }

    /**
     * Unified Nepal VAT math (supports inclusive and exclusive VAT modes).
     *
     * @return array{subtotal: float, discount: float, taxable_amount: float, vat_amount: float, total: float}
     */
    public static function computeTax(float $subtotal, float $discount, float $vatPercent, string $vatMode = 'inclusive'): array
    {
        $subtotal = round(max(0.0, $subtotal), 2);
        $discount = round(max(0.0, min($discount, $subtotal)), 2);
        $afterDiscount = round(max(0.0, $subtotal - $discount), 2);

        if ($vatPercent <= 0) {
            return [
                'subtotal' => $subtotal,
                'discount' => $discount,
                'taxable_amount' => $afterDiscount,
                'vat_amount' => 0.0,
                'total' => $afterDiscount,
            ];
        }

        if ($vatMode === 'exclusive') {
            $vatAmount = round($afterDiscount * $vatPercent / 100, 2);

            return [
                'subtotal' => $subtotal,
                'discount' => $discount,
                'taxable_amount' => $afterDiscount,
                'vat_amount' => $vatAmount,
                'total' => round($afterDiscount + $vatAmount, 2),
            ];
        }

        // VAT-inclusive (default retail pricing in Nepal)
        $vatAmount = round($afterDiscount * $vatPercent / (100 + $vatPercent), 2);
        $taxable = round($afterDiscount - $vatAmount, 2);

        return [
            'subtotal' => $subtotal,
            'discount' => $discount,
            'taxable_amount' => $taxable,
            'vat_amount' => $vatAmount,
            'total' => $afterDiscount,
        ];
    }

    /**
     * Convert numeric rupee amount into Nepal / South Asian standard words.
     */
    public static function amountInWords(float $amount): string
    {
        $amount = round(max(0, $amount), 2);
        $rupees = (int) floor($amount);
        $paisa = (int) round(($amount - $rupees) * 100);

        $words = 'Rupees '.self::numberToSouthAsianWords($rupees);
        if ($paisa > 0) {
            $words .= ' and '.self::numberToSouthAsianWords($paisa).' Paisa';
        }

        return $words.' Only';
    }

    private static function numberToSouthAsianWords(int $num): string
    {
        if ($num === 0) {
            return 'Zero';
        }

        $ones = [
            '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
            'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
            'Seventeen', 'Eighteen', 'Nineteen',
        ];
        $tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

        $twoDigits = function (int $n) use ($ones, $tens): string {
            if ($n < 20) {
                return $ones[$n];
            }

            return trim($tens[(int) floor($n / 10)].' '.$ones[$n % 10]);
        };

        $parts = [];
        $crore = (int) floor($num / 10000000);
        $num %= 10000000;
        if ($crore > 0) {
            $parts[] = self::numberToSouthAsianWords($crore).' Crore';
        }

        $lakh = (int) floor($num / 100000);
        $num %= 100000;
        if ($lakh > 0) {
            $parts[] = $twoDigits($lakh).' Lakh';
        }

        $thousand = (int) floor($num / 1000);
        $num %= 1000;
        if ($thousand > 0) {
            $parts[] = $twoDigits($thousand).' Thousand';
        }

        $hundred = (int) floor($num / 100);
        $num %= 100;
        if ($hundred > 0) {
            $parts[] = $ones[$hundred].' Hundred';
        }

        if ($num > 0) {
            $parts[] = $twoDigits($num);
        }

        return implode(' ', $parts);
    }
}

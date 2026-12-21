# OolaEdNerve fee-dues restoration patch

## What this patch corrects

The approved legacy lump-sum settlement workflow previously reduced each `student_fee_dues.amount`
to the revised payable amount. In the supplied database, the approved requests represent a
payment arrangement (₹30,000 paid now, ₹34,000 to be paid later), not a concession. The original
fee-head amounts are retained in `admission_fee_adjustments.dues_snapshot`.

The updated command restores each fee-head's original assessed amount from that immutable snapshot,
leaves `paid_amount` and payment/receipt records untouched, and recalculates the row status:
`paid`, `partial`, or `pending`.

The student Fees & Payments API and the JSPM Admin Student Ledger both calculate each fee-head's
outstanding amount as:

    outstanding = restored assessed amount - actual paid amount

Both screens already consume the API's `outstanding_dues`; after restoration, the same fee-head
breakdown will appear in both. The student screen now also falls back to the academic-session code
when the session name is unavailable, matching the admin ledger.

## Safe production procedure

Run from `ednerve-api` after deploying this patch.

1. Dry-run the institution's eligible legacy settlement adjustments:

    php artisan finance:restore-settlement-dues --all --institution=4

2. Review the output. For the affected student, the original assessed total should be ₹64,000,
   actual paid total ₹30,000, and outstanding total ₹34,000. The fee-head rows must add up to
   exactly those totals. The command refuses ambiguous duplicate snapshots for the same student,
   mismatched fee rows, or snapshots whose total differs from `original_amount`.

3. Only after confirming the dry-run output, apply:

    php artisan finance:restore-settlement-dues --all --institution=4 --apply

4. Run the dry-run command again. It should now show the restored assessed totals and the same
   ₹34,000 outstanding balance. This is idempotent; it does not add payments or alter receipts.

If you prefer to process one record at a time, use its adjustment ID instead:

    php artisan finance:restore-settlement-dues 1
    php artisan finance:restore-settlement-dues 1 --apply

Do not run `migrate:fresh`, delete fee rows, or edit `paid_amount` manually.

## Verification status

- PHP syntax check: passed for the updated restoration command.
- Full Laravel feature tests were not run here because this source archive does not include
  `vendor/`.
- Frontend TypeScript/Vite build was not run here because this source archive does not include
  `node_modules/`.

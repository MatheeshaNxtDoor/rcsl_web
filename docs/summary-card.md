# Summary Card — Implementation Guide

Reference: reservation extras step, right-hand column card (vehicle + plan + extras + total + CTA).

## Where it lives

`src/components/sections/Reservation/ReservationFlow.tsx`, inside the `step == 'extras'` block.
The layout grid is `grid-cols-6`: plans currently occupy `col-span-4` → place the summary card in the remaining `col-span-2`.

## Data sources (all already in ReservationFlow state)

| Card row | Source | Field(s) |
|---|---|---|
| Vehicle name | `selectedVehicle` | `selectedVehicle.name` |
| Vehicle price | `selectedVehicle` | `selectedVehicle.totalPriceWithoutTaxes` (excl. taxes) |
| Plan name | `selectedPlanPricing.packageKey` | `t(\`reservation_page.plans_and_extras.plan_names.${packageKey}\`)` |
| Plan price | `selectedPlanPricing.totalPrice.withoutTaxes` | excl. taxes; taxes itemized separately |
| Tax row | `summaryTaxes` | computed as (incl − excl) of vehicle + plan totals; label from `taxesDetails[].name` (joined with ` + ` if several) |
| Extras rows | `selectedExtras` ⚠️ **not built yet** | see "Known gaps" |
| Total | computed | `selectedVehicle.totalPrice + parseFloat(selectedPlanPricing.totalPrice.withTaxes.amount) + extrasTotal` |
| CTA button | — | existing `Button` component, `type="button"` |

`selectedPackageId` (15/16/17) is what gets written to HQ/cart later — the card itself only reads.

## i18n keys

Already translated (en/fr/ru):

- `reservation_page.summary` — "Summary"
- `reservation_page.plans_and_extras.extras` — "Extras"
- `reservation_page.plans_and_extras.plan_names.{standard,plus,premium}`
- `reservation_page.continue_to_review` — CTA label

**"Free" label** — decided against it: a $0.00 plan simply renders its amount (`USD 0.00`). No extra key needed.

## Icons

`lucide-react` (already a dependency, used in `ReservationForm.tsx`):

- Vehicle row → `Car`
- Plan row → `ShieldCheck` (or `Shield`)
- Extras row → `Gift`

## Formatting notes

- Currency arrives lowercase from HQ (`"usd"`) — wrap in `<span className="uppercase">`, as done on the plan cards.
- Plan/base amounts are **strings** — `parseFloat()` before arithmetic.
- Vehicle amounts are **numbers** — `.toFixed(2)` for display.
- Keep the excl.-taxes style consistent with plan cards: primary line bold, secondary line `!text-[0.85rem] text-[#666]`.

## Card structure (skeleton)

```tsx
<div className="col-span-2">
  <div className="flex flex-col gap-[1.25rem] rounded-[0.625rem] border border-[#D9D9D9] p-[1.25rem]">
    <h3>{t('reservation_page.summary')}</h3>

    {/* Vehicle */}
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-[0.625rem]">
        <Car size={20} />
        <p>{selectedVehicle?.name}</p>
      </div>
      <p>USD {selectedVehicle?.totalPrice.toFixed(2)}</p>
    </div>

    {/* Plan */}
    {selectedPlanPricing && (
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-[0.625rem]">
          <ShieldCheck size={20} />
          <p>{t(`reservation_page.plans_and_extras.plan_names.${selectedPlanPricing.packageKey}`)}</p>
        </div>
        <p>
          {parseFloat(selectedPlanPricing.totalPrice.withTaxes.amount) === 0
            ? t('reservation_page.free')
            : `${selectedPlanPricing.totalPrice.withTaxes.currency.toUpperCase()} ${selectedPlanPricing.totalPrice.withTaxes.amount}`}
        </p>
      </div>
    )}

    {/* Extras — phase 2, after selectedExtras exists */}

    <hr className="border-[#D9D9D9]" />

    {/* Total */}
    <div className="flex items-center justify-between">
      <p className="!font-semibold">{t('reservation_page.total')}</p>
      <p className="!font-semibold">USD {grandTotal.toFixed(2)}</p>
    </div>

    <Button variant="primary" type="button">
      {t('reservation_page.continue_to_review')}
    </Button>
  </div>
</div>
```

## Status / known gaps

Built as `SummaryCard.tsx` (rendered by `ReservationFlow.tsx` in the `col-span-2` beside the plans grid, which lives in `PlansSection.tsx`): Summary title, vehicle row, plan row (raw amount, no "Free" label), divider, total (vehicle + plan), CTA button. Plan/summary types live in `./types.ts`. The CTA is intentionally **not wired** — no `onClick` yet.

1. ~~Extras selection state~~ — done: `selectedExtras` (`Record<chargeId, quantity>`) in `ReservationFlow`, `ExtrasSection` renders addon cards with steppers, and the summary card lists `{qty}x {label}` rows under a Gift-icon "Extras" header. Extras are included in `summarySubtotal`, `summaryTaxTotal` (each contributes `qty × (incl − excl)`), and `summaryTotalPrice`.
2. **CTA behavior** — when ready: advance to the `finalize` step, and persist `selectedPackageId` + `selectedExtras` to `saved_carts` / `cart_additional_charges`.

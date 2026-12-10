# Osuthuru: written test cases

Four risky areas, 15 cases: positive (P), negative (N) and boundary (B). "Automated by" names the PHPUnit test (`tests/`) or Playwright spec (`e2e/tests/`) that checks the case. **Manual** means no automated test exists yet.

Run them: `docker compose exec web composer test` (PHPUnit) and, with the shop running and demo data loaded, `cd e2e && E2E_ADMIN_EMAIL=... E2E_ADMIN_PASSWORD=... npx playwright test`.

Demo data: customer `nimali@demo.invalid`; product 1 has a published SAMPLE "avoid when pregnant" safety entry; batches `DEMO-NEEM-01` (genuine) and `DEMO-BALM-03` (recalled). All health text is placeholder text, not medical information.

## 1. Safety checker

| ID | Feature | Precondition | Steps | Expected | Automated by |
|---|---|---|---|---|---|
| SAF-01 (P) | Warning before payment | Product 1 in the cart; signed in | 1. Open checkout. 2. Tick "pregnant" in Check Safety, press Check. 3. Try to place the order without the acknowledgement box | A red "avoid" warning is shown above the Place Order button; the order is not placed until the acknowledgement box is ticked | `Phase4DoshaAndSafetyTest::testAvoidMatchWarnsAndBlocksUntilAcknowledged`; `e2e/tests/safety-checker.spec.ts` (warning is shown before payment) |
| SAF-02 (N) | No false alarm | Product 1 in the cart | 1. Open checkout without using the checker (or answer with a flag that does not match) | No acknowledgement box; checkout is not blocked | `Phase4DoshaAndSafetyTest::testNonMatchingAnswersDoNotBlock`; `e2e/tests/safety-checker.spec.ts` (no warning when the checker was not used) |
| SAF-03 (N) | Answers are not stored | Any product | 1. Tick flags and press Check. 2. Compare every database table before and after | No table changes; the answers exist only in the visitor's session | `Phase4DoshaAndSafetyTest::testAnswersStayInTheSessionOnly` |

## 2. Payments

| ID | Feature | Precondition | Steps | Expected | Automated by |
|---|---|---|---|---|---|
| PAY-01 (P) | Cash on delivery | Item in the cart; signed in | 1. Checkout, choose Cash on Delivery, place the order | Order confirmation page; order is unpaid; stock is taken at once; marked paid when Delivered | `Phase2CommerceTest::testCodOrderDropsStockAtPlacementAndMarksPaidOnDelivered`; `e2e/tests/guest-checkout.spec.ts` |
| PAY-02 (P/N) | Bank transfer | Bank details saved in Shop Settings | 1. Place a bank transfer order. 2. Try to confirm it before payment. 3. Press "Payment received" twice | Bank transfer is offered only with bank details; an unpaid order cannot be processed; payment is recorded once and stock is taken once | `StoreFeaturesTest::testBankTransferNeedsAnAccount`, `::testUnpaidOrdersCannotBeProcessed`, `::testBankPaymentIsRecordedByHandOnlyOnce` |
| PAY-03 (P/B) | PayHere success | PayHere keys set; order placed with PayHere | 1. Send a correctly signed notification (status 2). 2. Send the same notification again | Order becomes paid once; stock falls once; the repeat changes nothing | `PayHereTest::testSuccessfulPaymentCountsOnce` |
| PAY-04 (N) | PayHere failure and forgery | PayHere order exists | 1. Send a notice with a wrong signature, amount, currency, merchant or order. 2. Send a "failed" notice | Forged or mismatched notices are refused and nothing changes; a failed payment can be tried again | `PayHereTest::testForgedOrMismatchedNotificationsAreRefused`, `::testFailedPaymentCanBeRetriedAndChargebackStays` |
| PAY-05 (N) | Stripe cancel / failure | Stripe test keys in `.env` | 1. Choose card at checkout. 2. Cancel on the Stripe page. 3. Post a webhook with a wrong signature | Customer returns to checkout; the order stays unpaid and no stock is taken; the bad webhook is rejected (400). Card is not offered at all without keys | **Manual** (needs Stripe test keys; no Stripe test exists). Only "card hidden without keys" is automated: `PayHereTest::testOnlineMethodsAppearOnlyWithTheirKeys` |

## 3. QR verification

| ID | Feature | Precondition | Steps | Expected | Automated by |
|---|---|---|---|---|---|
| QR-01 (P/B) | Genuine | Batch active | 1. Open the batch's verify address (also on its expiry day) | "Genuine"; a batch is still usable on its expiry date | `Phase5TraceabilityAndAssistantTest::testStatusIsGenuineExpiredOrRecalled`; `e2e/tests/qr-verify.spec.ts` (Genuine) |
| QR-02 (B) | Expired | Batch expired yesterday | 1. Open the verify address | "Expired" | `Phase5TraceabilityAndAssistantTest::testStatusIsGenuineExpiredOrRecalled`; `e2e/tests/qr-verify.spec.ts` (Expired) |
| QR-03 (N) | Recalled | Admin recalls a batch | 1. Open the verify address | "Recalled", even if the date is still valid | `Phase5TraceabilityAndAssistantTest::testStatusIsGenuineExpiredOrRecalled`; `e2e/tests/qr-verify.spec.ts` (Recalled) |
| QR-04 (N) | Unknown or copied code | None | 1. Open `/verify?t=` with a made-up token. 2. Scan one code from more than 50 different addresses | The made-up token shows an error, never "Genuine"; heavy scanning raises a duplicate warning; internal notes are never shown | `e2e/tests/qr-verify.spec.ts` (unknown address); `Phase5TraceabilityAndAssistantTest::testDuplicateWarningNeedsMoreThanFiftySources`, `::testVerifyPageShowsStatusButNotInternalNotes` |

## 4. Checkout: delivery fee and coupons

| ID | Feature | Precondition | Steps | Expected | Automated by |
|---|---|---|---|---|---|
| CHK-01 (P) | Fee by district | Zones as seeded (Colombo Rs. 250, Kandy Rs. 400) | 1. Calculate the fee for Colombo and Kandy with a Rs. 1,500 order | The two fees differ and match the zone table | `Phase2CommerceTest::testDeliveryFeeChangesWithDistrictAndFreeOverThreshold` |
| CHK-02 (B) | Free delivery threshold | Colombo free over Rs. 4,000 | 1. Order Rs. 3,999.99. 2. Order exactly Rs. 4,000. 3. Order Rs. 4,500. 4. Use an unknown district | 3,999.99 pays the fee; 4,000 and 4,500 are free (the rule is "at least"); an unknown district is refused | Partly: the test covers Rs. 1,500 and Rs. 4,500 only. The exact 4,000 boundary and the unknown district are **manual** |
| CHK-03 (N/B) | Coupon rules | Coupons with different limits | 1. Use an expired coupon. 2. Use a one-use coupon twice (second customer). 3. Use a coupon on an order below its minimum | Expired and used-up coupons are refused with a clear message; a valid one gives the right discount and shows on the invoice; below the minimum is refused | `Phase2CommerceTest::testCouponRejectsExpiredAndMaxUsesAndShowsOnInvoice` (expired, used up, discount, invoice). Below the minimum order is **manual** |

## Known gaps

- Stripe has no automated test (PAY-05).
- Boundary cases CHK-02 (exactly Rs. 4,000) and CHK-03 (below the minimum order) are manual.
- The browser tests change the development database a little: they add one cash on delivery order and one expired batch per run, and remove the product they create. Use a throwaway database if that matters.

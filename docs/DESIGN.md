# Osuthuru: design in one page

Plain PHP 8.3 (no framework), MySQL 8 through PDO, and an optional Python FastAPI service. The aim is a shop that **keeps working when a part is missing**: no payment keys, no AI key, no Python service.

## Layers

```
Browser → public/index.php + routes/*.php → src/Service/* → src/Repository/* → PDO → MySQL
```

| Layer | Job |
|---|---|
| `public/index.php`, `routes/` | HTTP only: CSRF check, sign-in guard, input rules, choose the template |
| `src/Service/` | Business rules: checkout and stock, payment confirmation, quiz scoring, recommendations, forecasts |
| `src/Repository/` | SQL for one topic (products, herbs, quiz, blog...), always prepared statements |
| `src/Core/` | Plumbing: `Auth`, `Csrf`, `Database` (PDO), `Env`, `Lang` (English/Sinhala), `Mailer`, `View`, `FormRules`, `Upload`, `Migrator` |
| `src/Payment/` | One class per way to pay, all behind the `PaymentGateway` interface |
| `src/Llm/` | The assistant's model client: the `LlmClient` interface and `GeminiClient` |

The layering is a convention, not a wall: routes read simple lists straight from repositories, and `CheckoutService` runs its own transactional SQL so an order and its stock change commit together.

## Pattern 1: Strategy (payments)

`CheckoutService::getGateway($method)` returns a `PaymentGateway`. Cash on delivery, bank transfer, PayHere and Stripe each implement `initiatePayment()`; the checkout route calls it without knowing which one it got.

```mermaid
classDiagram
  class PaymentGateway {
    <<interface>>
    +getCode() string
    +getName() string
    +initiatePayment(orderId, totalAmount, context) array
  }
  PaymentGateway <|.. CodGateway
  PaymentGateway <|.. BankTransferGateway
  PaymentGateway <|.. PayHereGateway
  PaymentGateway <|.. StripeGateway
  CheckoutService --> PaymentGateway
  PayHereGateway --> PayHereService
```

**Why:** a new gateway is a new class; the order, stock and cart logic in `CheckoutService` does not change. Only its one-line lookup (`getGateway`), the list of offered methods and the `payment_method` column (a migration) grow. Online methods appear only when their keys exist in `.env`.

## Pattern 2: Fallback (Python service)

`MlClient::get()` calls the FastAPI service with a **3 second limit** (1 second to connect). On any failure it returns `null` and pauses calls for 30 seconds so pages stay fast. `RecommendationService` and `ForecastService` then use plain SQL results or a moving average, and report `source: ml` or `fallback`.

**Why:** the Python service is an improvement, not a dependency. The shared-hosting install runs without it. Covered by `Phase6RecommendationTest`.

## Pattern 3: Interface with a null fallback (assistant)

`GeminiClient implements LlmClient`. `GeminiClient::fromEnv()` returns `null` when no key is set, and `AssistantService::ask(?LlmClient $client)` then answers from the shop's own catalogue search with a disclaimer. With a key, a second model is tried when the first is busy or slow, within one time limit.

**Why:** the assistant never needs a network call to be testable or usable, and the key stays on the server. Tests pass a fake client (`Phase5TraceabilityAndAssistantTest`, `GeminiFallbackTest`).

## One more rule worth knowing

An order becomes **paid** only when PayHere's signed notification is verified (`PayHereService::handleNotification`): signature, merchant, amount and currency must all match. Returning to the shop proves nothing.

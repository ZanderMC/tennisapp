# API test cases

These cases cover authentication, availability, booking, checkout access, and
order creation. The E2E checkout scenario uses a mock order response.

## Preconditions

- The application is running at `http://localhost:3000`.
- `DATABASE_URL` is configured and migrations are applied.
- Protected cases use an authenticated test user and preserve its session cookies.
- Use a date in the next seven days and an available slot for booking cases.

## Authentication

| ID | Endpoint | Case | Request | Expected result | Estado |
|---|---|---|---|---|---|
| AUTH-01 | `/api/auth/sign-up/email` | Creates a user with valid data | HTTP `POST` with unique `name`, `email`, and password of at least 8 characters | `200`; a session is created | PASADO |
| AUTH-02 | `/api/auth/sign-up/email` | Rejects an existing email | HTTP `POST`; repeat `AUTH-01` with the same email | Non-success response; no duplicate user | PASADO |
| AUTH-03 | `/api/auth/sign-in/email` | Logs in with valid credentials | HTTP `POST` with the test user's email and password | `200`; authenticated session cookie is returned | PASADO |
| AUTH-04 | `/api/auth/sign-in/email` | Rejects invalid credentials | HTTP `POST` with an unknown email or wrong password | Non-success response; no authenticated session | PASADO |

## Availability and bookings

| ID | Endpoint | Case | Request | Expected result | Estado |
|---|---|---|---|---|---|
| BOOK-01 | `/api/bookings` | Returns booked slots for a valid date | HTTP `GET` with `courtName=Court 1` and `selectedDate=YYYY-MM-DD` | `200`; response contains `bookedSlots` array | PASADO |
| BOOK-02 | `/api/bookings` | Rejects missing availability parameters | HTTP `GET` without `courtName` or `selectedDate` | `400`; explains required parameters | PASADO |
| BOOK-03 | `/api/bookings` | Rejects an invalid date | HTTP `GET` with a malformed date such as `2026-99-99` | `400`; invalid-date message | PASADO |
| BOOK-04 | `/api/bookings` | Rejects an unauthenticated booking | HTTP `POST` without the session cookie | `401`; booking is not created | PASADO |
| BOOK-05 | `/api/bookings` | Creates a booking | HTTP `POST` with authentication and `courtName`, valid date, one available slot, and total | `201`; response says `Reserva creada` | PASADO |
| BOOK-06 | `/api/bookings` | Prevents a duplicate booking | HTTP `POST`; repeat `BOOK-05` for the same court, date, and slot | `409`; slot is reported as already booked | PASADO |
| BOOK-07 | `/api/bookings` | Rejects incomplete booking data | HTTP `POST` with authentication but without court, date, or slots | `400`; booking is not created | PASADO |

## Checkout and orders

| ID | Endpoint | Case | Request | Expected result | Estado |
|---|---|---|---|---|---|
| CHECKOUT-01 | `/api/checkout/access` | Grants temporary payment-page access | HTTP `POST` | `200`; `payment_page_access=1` cookie exists with a five-minute lifetime | PASADO |
| ORDER-01 | `/api/checkout/orders` | Creates an order for an authenticated user | HTTP `POST` with authentication and court, date, slots, and positive total | `200`; response contains `orderId`, amount, currency, and status | PASADO |
| ORDER-02 | `/api/checkout/orders` | Rejects an unauthenticated order | HTTP `POST` with the same body but without a session cookie | `401`; order is not created | PASADO |
| ORDER-03 | `/api/checkout/orders` | Rejects invalid order data | HTTP `POST` with authentication and missing slots or a non-positive total | `400`; invalid-data message | PASADO |
| ORDER-04 | `/api/checkout/orders/{orderId}` | Reads an existing order | HTTP `GET` with a valid order ID | `200`; order belongs to the expected reservation | PASADO |
| ORDER-05 | `/api/checkout/orders/{orderId}` | Handles an unknown order | HTTP `GET` with a nonexistent order ID | `404`; `Orden no encontrada` | PASADO |

## Execution order

Run the cases in this order to avoid using stale data:

1. `AUTH-01` and `AUTH-03`
2. `BOOK-01`, `BOOK-05`, and `BOOK-06`
3. `CHECKOUT-01` and `ORDER-01`


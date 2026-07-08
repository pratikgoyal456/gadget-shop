# GadgetShop 🛒

A full-stack e-commerce web app for browsing and buying electronics — phones, TVs, fridges, laptops, and audio gear. Built with a vanilla JS frontend and an Express + MongoDB backend.

## Features

- Browse products by category with a live category filter
- Product detail view
- Cart with quantity controls and running total
- User registration and login (JWT-based auth)
- Checkout that creates an order tied to the logged-in user
- Order history endpoint for past orders

## Tech Stack

**Frontend:** HTML, CSS, vanilla JavaScript
**Backend:** Node.js, Express
**Database:** MongoDB (via Mongoose)
**Auth:** JSON Web Tokens (JWT), bcrypt for password hashing

## Project Structure

```
gadgetshop/
├── index.html      # App shell / markup
├── style.css       # Styling
├── app.js          # Frontend logic (fetch calls, cart, auth UI)
├── server.js       # Express server & API routes
├── models.js       # Mongoose schemas (User, Product, Order)
└── package.json
```

## Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) installed
- [MongoDB](https://www.mongodb.com/try/download/community) installed and running locally (or a MongoDB Atlas connection string)

### Setup

1. Clone the repo:
   ```bash
   git clone https://github.com/pratikgoyal456/gadget-shop.git
   cd gadget-shop
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. (Optional) Set environment variables. By default the app connects to `mongodb://127.0.0.1:27017/ecommerce` and uses a dev-only JWT secret. For anything beyond local testing, set:
   ```bash
   export MONGO_URL="your-mongodb-connection-string"
   export JWT_SECRET="a-long-random-secret"
   ```

4. Start the server:
   ```bash
   node server.js
   ```
   The API runs on `http://localhost:5000`.

5. Seed the database with sample products (one-time, visit in browser or curl):
   ```
   http://localhost:5000/api/seed
   ```

6. Open `index.html` in your browser (or serve it with any static file server) to use the app.

## API Endpoints

| Method | Endpoint             | Description                          | Auth required |
|--------|-----------------------|---------------------------------------|----------------|
| POST   | `/api/register`      | Create a new account                  | No             |
| POST   | `/api/login`         | Log in and receive a JWT              | No             |
| GET    | `/api/products`      | List all products                     | No             |
| GET    | `/api/products/:id`  | Get a single product's details        | No             |
| POST   | `/api/orders`        | Place an order                        | Yes            |
| GET    | `/api/orders/mine`   | Get the logged-in user's order history| Yes            |
| GET    | `/api/seed`          | Seed the database with sample products| No             |

## Notes

- The JWT secret defaults to an insecure dev value if `JWT_SECRET` isn't set — always set a real secret before deploying anywhere public.
- Passwords are hashed with bcrypt before being stored.

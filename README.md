# Finora Dashboard API

**The backend powering Finora – Your Finance, Under Control.**

Finora Dashboard API is a RESTful backend service built to power the Finora personal finance management platform. It handles authentication, user management, financial transactions, and expense tracking through a secure and scalable API.

## ✨ Features

- **Authentication & Authorization** – Secure user authentication using JSON Web Tokens (JWT).
- **User Management** – Manage user accounts and profiles.
- **Transaction Management** – Create, retrieve, update, and delete financial transactions.
- **Expense Tracking** – Organize and manage expenses.
- **Income Management** – Track and manage income records.
- **Data Validation** – Validate incoming requests and prevent invalid data.
- **Error Handling** – Centralized error handling and consistent API responses.
- **Database Integration** – Store and manage application data using MongoDB.

## 🛠️ Tech Stack

- **Node.js** – JavaScript runtime environment.
- **Express.js** – Backend framework for building RESTful APIs.
- **MongoDB** – NoSQL database.
- **Mongoose** – MongoDB object modeling.
- **JWT** – Token-based authentication and authorization.

## 📁 Project Structure

```text
finora-dashboard-api/
├── src/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── services/
│   ├── utils/
│   ├── validators/
│   └── app.ts
├── .env.example
├── package.json
├── tsconfig.json
└── server.ts
```

## 🚀 Getting Started

### Installation

1. Clone the repository:

```bash
git clone https://github.com/ahmedtalaat-dev/finora-dashboard-api.git
```

2. Navigate to the project directory:

```bash
cd finora-dashboard-api
```

3. Install dependencies:

```bash
npm install
```

4. Configure environment variables:

Create a `.env` file in the root directory:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
JWT_EXPIRES_IN=1d
CLIENT_URL=http://localhost:3000
```

5. Start the development server:

```bash
npm run dev
```

6. The API will be available at:

```text
http://localhost:5000/api
```

## 🔐 Environment Variables

| Variable | Description |
|---|---|
| PORT | Server port |
| NODE_ENV | Application environment |
| MONGODB_URI | MongoDB connection string |
| JWT_SECRET | Secret key used for JWT signing |
| JWT_EXPIRES_IN | JWT expiration duration |
| CLIENT_URL | Frontend application URL |

## 🔗 Related Repository

- [Finora Dashboard](https://github.com/ahmedtalaat-dev/finora-dashboard)

## 📌 Project Status

Currently under development.

## 📄 License

This project is licensed under the MIT License.

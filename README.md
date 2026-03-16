# Blockchain Academic Certificate Verification System

A decentralized system for issuing and verifying academic certificates using blockchain technology.
This project uses **Ethereum smart contracts**, **IPFS for storage**, and a **React frontend** to ensure certificates cannot be forged or altered.

---

# Project Overview

Traditional academic certificates can be easily forged or manipulated. This system solves that problem by storing the **cryptographic hash of certificates on the blockchain**, allowing employers and institutions to verify certificates securely.

## Key Idea

* The **certificate file** is stored on **IPFS**
* The **certificate hash** is stored on the **Ethereum blockchain**
* Anyone can verify the certificate authenticity using the hash or QR code

---

# System Architecture

Actors:

* **University (Issuer)** – issues certificates
* **Student (Holder)** – receives certificate
* **Employer (Verifier)** – verifies certificate authenticity

Architecture Flow:

```
React Frontend
        ↓
Node.js Backend
        ↓
IPFS (store certificate file)
        ↓
Ethereum Smart Contract (store certificate hash)
        ↓
MetaMask Wallet
```

---

# Technology Stack

Frontend:

* React (Vite)
* Ethers.js

Backend:

* Node.js
* Express.js

Blockchain:

* Solidity
* Hardhat
* Ethereum Local Network

Storage:

* IPFS (Docker)

Wallet:

* MetaMask

---

# Project Structure

```
blockchain-cert-verification-react-ipfs

├── contracts
│   └── CertificateRegistry.sol

├── scripts
│   └── deploy.js

├── backend
│   └── server.js

├── frontend-react
│   ├── src
│   │   └── App.jsx
│   └── index.html

├── uploads
│   └── test-certificate.pdf

├── .env
├── package.json
└── README.md
```

---

# Prerequisites

Install the following software before running the project:

* Node.js
* Docker
* MetaMask Browser Extension

---

# Installation

Clone the project and install dependencies.

```bash
git clone <repository-url>
cd blockchain-cert-verification-react-ipfs
npm install
npm install kubo-rpc-client
```

Install frontend dependencies:

```bash
cd frontend-react
npm install
```

---

# Environment Configuration

Create a `.env` file in the project root:

```
PORT=3001
FRONTEND_BASE_URL=http://localhost:5173
IPFS_API_URL=http://127.0.0.1:5001
IPFS_GATEWAY_URL=http://127.0.0.1:8080/ipfs
SEPOLIA_RPC_URL=
PRIVATE_KEY=
```

For the local demo, **Sepolia is not required**.

---

# Running the Project

Follow the steps below in order.

---

## 1 Start IPFS with Docker

Run:

```
docker run -d --name ipfs -p 4001:4001 -p 5001:5001 -p 8080:8080 ipfs/kubo:v0.40.0

or: docker run -d --name ipfs -p 4001:4001 -p 4001:4001/udp -p 127.0.0.1:5001:5001 -p 127.0.0.1:8080:8080 ipfs/kubo:v0.40.1
```

Verify IPFS Web UI:

```
http://127.0.0.1:5001/webui
```

---

## 2 Start Local Blockchain

Run Hardhat node:

```
npx hardhat node
```

This starts a local Ethereum blockchain at:

```
http://127.0.0.1:8545
```

---

## 3 Add Hardhat Network to MetaMask

Network Name:

```
Hardhat Local
```

RPC URL:

```
http://127.0.0.1:8545
```

Chain ID:

```
31337
```

Currency Symbol:

```
ETH
```

---

## 4 Import Hardhat Account

Copy one private key shown in the Hardhat terminal and import it into MetaMask.

This account will have **10,000 test ETH**.

---

## 5 Compile Smart Contract

Run:

```
npx hardhat compile
```

---

## 6 Deploy Smart Contract

Run:

```
npx hardhat run scripts/deploy.js --network localhost
```

Example output:

```
CertificateRegistry deployed to:
0x123456789...
```

Save the contract address.

---

## 7 Start Backend Server

Run:

```
npm run server
```

Backend runs on:

```
http://localhost:3001
```

---

## 8 Start React Frontend

Run:

```
cd frontend-react
npm run dev
```

Open:

```
http://localhost:5173
```

---

# Testing the System

1. Connect MetaMask wallet
2. Upload a certificate file
3. Certificate is uploaded to IPFS
4. Hash is stored in blockchain
5. QR code generated
6. Employer verifies certificate using blockchain data

---

# Features

* Secure certificate issuance
* Blockchain-based verification
* IPFS decentralized storage
* QR code verification
* MetaMask wallet integration

---

# Example Use Case

University issues certificate → Student receives certificate → Employer verifies certificate authenticity via blockchain.

---

# Future Improvements

* Deploy on Ethereum Sepolia testnet
* Add user authentication
* Add university admin dashboard
* Mobile verification app
* Integration with university databases

---

# License

This project is for educational and research purposes.
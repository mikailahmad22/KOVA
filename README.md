# KOVA
KOVA is a cross-border escrow and settlement platform built for international freelance and software export contracts. It protects both clients and contractors through IP-shielded scope discussions, a 20% initial in-app hold, SHA-256 watermarked deliverable previews, and atomic multi-currency payouts (USD, EUR, GBP, and PKR) with a 1% protocol fee.
## How It Works

1. **IP-Shielded Scope Chat:** Clients and freelancers agree on project terms before locking funds, while sensitive repository links and API keys remain automatically hidden.
2. **20% Initial In-App Hold:** The client transfers 20% of the contract value in-app (with transfer-out blocked until verification). If the client cancels before delivery, the 20% deposit is forfeited to prevent spam, with 10% compensating the freelancer.
3. **Vault Lock & Watermarked Preview:** Once the freelancer accepts the deal, deliverables are hashed via SHA-256 and locked in the vault while the client inspects a watermarked preview.
4. **80% Release & Atomic Settlement:** After verifying the preview, the client pays the remaining 80% to unlock the final file. The freelancer receives 99% of the total contract in their chosen payout currency, and 1% goes to the protocol treasury.

## Core Features

- **Dual Client & Freelancer Portals:** Separate interfaces for depositors and beneficiaries to manage scope chats, fund contracts, submit previews, and release final files.
- **Immutable Compliance & Audit Ledger:** Logs every state transition (`FUNDS_LOCKED`, `ESCROW_ACCEPTED`, `VAULT_LOCKED`, `ATOMIC_SETTLEMENT`, `KEY_RELEASED`, and `DISPUTE_FROZEN`) with timestamps and SHA-256 verification hashes.
- **10,000-Deal Benchmark:** Simulates 10,000 cross-border contracts against direct wire transfers and traditional 15% marketplaces, measuring upfront capital freed, scam loss prevented, and net freelancer take-home yield.

## Screenshots

### Portal Selection
<img width="1000" height="514" alt="Portal Selection" src="https://github.com/user-attachments/assets/ab6136f9-c7d7-43dc-bf69-87b7eccaceae" />

### 10,000-Deal Simulator
<img width="1000" height="500" alt="10,000-Deal Monte Carlo Simulator" src="https://github.com/user-attachments/assets/95a0f80c-9240-48da-8f84-05c4add23ba9" />

### Chat (IP-Shield)
<img width="1000" height="490" alt="Client Scope Chat" src="https://github.com/user-attachments/assets/8520a338-a550-46f6-9b58-fdfe26b2ecaf" />

### 20% Initial Escrow Hold
<img width="1000" height="474" alt="20% Initial Escrow Hold" src="https://github.com/user-attachments/assets/ac1f84eb-0fde-4ed9-8d25-feee2eebc8e4" />

### Freelancer Acceptance
<img width="1000" height="511" alt="Freelancer Escrow Acceptance" src="https://github.com/user-attachments/assets/d5c1fab0-8a8e-4bc8-8162-42bed2f62450" />

### Final Verification 
<img width="1000" height="386" alt="Final Verification and Payout Release" src="https://github.com/user-attachments/assets/69ff9de2-5eb7-475f-b147-b359e678531e" />

### Compliance & Audits
<img width="1000" height="365" alt="Compliance and Audit Ledger" src="https://github.com/user-attachments/assets/ff645a81-9be8-413a-92d7-837e47c2928f" />

### Comparative Results
<img width="1000" height="524" alt="Clearing Architecture Comparative Results" src="https://github.com/user-attachments/assets/17c6cea7-998c-476b-99ce-8b5132d2c5b7" />





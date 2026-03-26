# OCF-SPIN - Product Requirements Document

## Overview
**App Name:** OCF-SPIN (Organic Carbon Farming - Seeds, Pests, Infections, Nutrients)
**Created By:** Rupineni Kaanthi - Farmer, Independent Farming Lecturer & Scientist, Bamboo Farming Expert
**Mission:** If every farmer knows about this, no need to depend on anyone for agriculture issues

## User Personas
1. **Small/Medium Farmers** - 1-10 acres, need affordable guidance
2. **Organic Farmers** - Focus on natural/organic methods
3. **New Farmers** - Need comprehensive agricultural knowledge

## Core Requirements (Static)
- Mobile number-based authentication
- Multi-language support (English & Telugu)
- Subscription-based access (₹2,500/year Group Classes, ₹5,000 one-time Carbon Credits)
- AI-powered crop diagnosis (photo upload)
- SPIN knowledge database (Seeds, Pests, Infections, Nutrients)
- Farmer profile with land details and banking info

## What's Been Implemented (March 2026)

### Phase 1: Core Setup & Authentication ✅
- Landing page with OCF-SPIN branding (Organic & Earthy theme)
- Language toggle (English ↔ Telugu)
- JWT-based authentication with mobile + password
- 4-step registration flow (Basic Info → Bank Details → Land Details → Previous Crops)

### Phase 2: User Management ✅
- Farmer profile with multiple survey numbers (wet/dry land)
- Bank account details for future crop payments
- Previous crops tracking by category (Grains, Cereals, Pulses, etc.)
- Farming method tracking (Natural/Organic/Chemical)

### Phase 3: Subscription System ✅
- Group Classes: ₹2,500/year (crop practice sheet, training, SPIN access)
- Carbon Credits Climate Program: ₹5,000 one-time (evaluation stages, certification)
- Razorpay integration (DEMO mode - ready for production keys)
- Subscription status tracking and expiry

### Phase 4: SPIN Knowledge Database ✅
- **Seeds Page:** Carousel + grid with 4 seed types
- **Pests Page:** Category tabs (Sucking Pests, Moths, Caterpillars, Beetles, Weevils)
- **Infections Page:** Disease guide (Anthracnose, Blight, Viruses)
- **Nutrients Page:** 8-nutrient deficiency chart with symptoms & solutions

### Phase 5: AI Diagnosis Tool ✅
- Photo upload interface (drag & drop)
- GPT-4o Vision integration via Emergent LLM
- Diagnosis history tracking
- Telugu language support for results

### Phase 6: Premium Consultation ✅
- Consultation request form (crop type, extent, issue description)
- Language preference selection
- Request history with status tracking

## Tech Stack
- **Frontend:** React 19 + Tailwind CSS + Shadcn/UI
- **Backend:** FastAPI + Motor (async MongoDB)
- **Database:** MongoDB
- **AI:** OpenAI GPT-4o Vision (via Emergent LLM)
- **Payments:** Razorpay (demo mode)
- **Fonts:** Outfit (headings) + Manrope (body)

## Prioritized Backlog

### P0 - Critical (Blocking)
- None - All core features implemented

### P1 - High Priority (Next Sprint)
- [ ] Real Razorpay integration with production keys
- [ ] WhatsApp/SMS notification integration
- [ ] Crop practice sheet PDF downloads
- [ ] More detailed seed/pest/disease data

### P2 - Medium Priority
- [ ] Admin dashboard for managing consultations
- [ ] Push notifications for consultation responses
- [ ] Offline mode for SPIN knowledge
- [ ] Video tutorials integration

### P3 - Nice to Have
- [ ] Community forum for farmers
- [ ] Weather integration
- [ ] Market price tracking
- [ ] Voice-based diagnosis (speak to diagnose)

## API Endpoints
- `/api/auth/register` - Farmer registration
- `/api/auth/login` - Farmer login
- `/api/farmers/profile` - Profile CRUD
- `/api/subscriptions/plans` - Get subscription plans
- `/api/subscriptions/create-order` - Create payment order
- `/api/subscriptions/verify-payment` - Verify payment
- `/api/spin/seeds` - Seeds knowledge
- `/api/spin/pests` - Pests knowledge
- `/api/spin/infections` - Infections knowledge
- `/api/spin/nutrients` - Nutrients chart
- `/api/diagnosis/analyze` - AI image analysis
- `/api/diagnosis/history` - Diagnosis history
- `/api/consultation/request` - Request consultation
- `/api/consultation/requests` - Get consultation history

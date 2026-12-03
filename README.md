# Gradko – Digitalni gradbeni dnevnik

Spletna aplikacija za digitalno vodenje gradbenega dnevnika, pregled projektov, evidenco delovnih ur, porabljenega materiala, fotografij gradbišča, izvoz poročil v PDF ter pripravo AI-povzetkov napredka.

**Produkcijska aplikacija:** [https://gradko-one.vercel.app](https://gradko-one.vercel.app)

---

## Namen aplikacije in poslovni problem

Na manjših in srednjih gradbiščih se dnevna evidenca del še vedno pogosto vodi na papirju ali v razpršenih preglednicah, kar povzroča izgubo podatkov, ročno seštevanje ur ter zamudno pripravo poročil za naročnike in nadzorne inženirje.

**Gradko** digitalizira in poenoti celoten proces vodenja gradbenega dnevnika v enotni odzivni spletni aplikaciji za namizne in mobilne naprave.

### Ciljni uporabniki
- Vodje gradbišč in odgovorni vodje del
- Gradbeni inženirji in nadzorni inženirji
- Manjša in srednja gradbena podjetja

---

## Glavne funkcionalnosti

- **Avtentikacija uporabnikov:** registracija s potrditvijo e-pošte, prijava, odjava, obnovitev seje ter varen postopek ponastavitve pozabljenega gesla (`/ponastavitev-gesla`).
- **Upravljanje projektov:** ustvarjanje, urejanje, brisanje (s potrditvenim oknom), iskanje, filtriranje po statusu ter neobvezen vnos nadzornega inženirja.
- **Dnevni vnosi gradbenega dnevnika:** vnos datuma, vremena, števila delavcev, delovnih ur, opisa del, opomb ter dinamičnega seznama porabljenega materiala.
- **Fotografije gradbišča:** nalaganje slik (JPEG, PNG, WebP do 5 MB) v zasebni Supabase Storage ter prikaz prek časovno omejenih podpisanih URL-jev.
- **Dnevna poročila in izvoz v PDF:** samodejno strežniško številčenje poročil (`GD-YYYY-NNN`), pregled s slovenskimi šumniki in izvoz v PDF prek tiskalnega pogovornega okna (`@media print`).
- **AI-povzetek napredka:** priprava strokovnega slovenskega povzetka za zadnjih 7 dni, zadnjih 30 dni ali celoten projekt prek Supabase Edge Function in Google Gemini API, z možnostjo kopiranja in izvoza v PDF.
- **Odziven uporabniški vmesnik:** prilagojen namiznim računalnikom, tablicam in mobilnim telefonom (kartični prikaz namesto širokih tabel na manjših zaslonih).

---

## Uporabljena orodja in tehnologije

- **Frontend:** React 19, TypeScript, Vite 6, Tailwind CSS 3, React Router 7, Lucide React
- **Backend in BaaS:** Supabase (Auth, PostgreSQL z RLS, Storage, Edge Functions na Deno)
- **Umetna inteligenca:** Google Gemini API (`generateContent`) prek Supabase Edge Function
- **Gostovanje:** Vercel (SPA prepisi prek `vercel.json`)

---

## Arhitektura aplikacije

- `src/pages/` – zasloni aplikacije (`LoginPage`, `RegisterPage`, `ResetPasswordPage`, `DashboardPage`, `ProjectsPage`, `ProjectDetailsPage`, `DailyEntryFormPage`, `DailyReportPage`), razdeljeni z `React.lazy` in `Suspense`.
- `src/components/` – ponovno uporabljive UI-komponente (`Button`, `Card`, `Modal`, `ResponsiveTable`, `AlertBanner`, `PasswordStrengthChecklist`, `ProjectFormModal`, `ProjectAiSummaryCard`, `AppLayout`).
- `src/services/` – ločen podatkovni in avtentikacijski sloj (`authService.ts`, `dataService.ts`, `aiSummaryService.ts`).
- `src/context/GradkoContext.tsx` – osrednje upravljanje uporabniške seje, stanja obnovitve gesla ter podatkov projektov in vnosov.
- `src/utils/` – oblikovanje slovenskih datumov/števil (`formatters.ts`), stroge številske omejitve (`numberValidation.ts`), politika gesel (`passwordValidation.ts`) in odjemalec Supabase (`supabase.ts`).
- `supabase/` – SQL-shema (`schema.sql`), postopne migracije (`supabase/migrations/`) ter strežniška funkcija (`supabase/functions/generate-project-summary/index.ts`).

---

## Navodila za lokalni zagon

### Predpogoji
- Node.js LTS (priporočeno v20+) in npm
- Ustvarjen projekt v [Supabase](https://supabase.com/)

### Postopek
```bash
# 1. Kloniraj repozitorij
git clone https://github.com/jakasesel-cyber/Gradko.git
cd Gradko

# 2. Namesti odvisnosti
npm install

# 3. Ustvari lokalno okoljsko datoteko iz predloge
cp .env.example .env.local
# Nato v .env.local vpiši svoj VITE_SUPABASE_URL in VITE_SUPABASE_PUBLISHABLE_KEY

# 4. Zaženi lokalni razvojni strežnik
npm run dev
```

Produkcijska gradnja:
```bash
npm run build
```

---

## Potrebne okoljske spremenljivke

### Frontend (`.env.local` in Vercel Environment Variables)
Glejte predlogo [.env.example](.env.example):

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_key_here
```

> **Opomba:** V frontendu se uporablja izključno javni/publishable ključ. Ključa `service_role` in `GEMINI_API_KEY` se nikoli ne vključujeta v frontend ali Git.

### Supabase Edge Functions Secrets
Za delovanje funkcije `generate-project-summary` v **Supabase Dashboard → Edge Functions → Secrets** nastavite:
- `GEMINI_API_KEY` – vaš Google AI Studio / Gemini API ključ (obvezno)
- `GEMINI_PRIMARY_MODEL` – neobvezno (privzeto: `gemini-flash-latest`)
- `GEMINI_FALLBACK_MODEL` – neobvezno (privzeto: `gemini-2.5-flash-lite`)

---

## Konfiguracija Supabase in SQL-migracije

1. V **Supabase Dashboard → SQL Editor** zaženite osnovno shemo [supabase/schema.sql](supabase/schema.sql), ki ustvari tabele `profiles`, `projects`, `daily_entries`, `materials`, `photos`, `report_counters`, vklopi RLS politike, dodeli `GRANT` dovoljenja vlogi `authenticated` ter pripravi zasebni bucket `site-photos`.
2. Če nadgrajujete obstoječo bazo po korakih, uporabite migracije v mapi `supabase/migrations/`:
   - `20261129_fix_report_number.sql` – generiranje številk poročil nad `999` in zaščita pred ročnim spreminjanjem
   - `20261129_add_project_supervisor.sql` – neobvezen stolpec `supervisor_name` na projektih
   - `20261203_numeric_limits.sql` – `CHECK` omejitve za delavce, ure in količine materiala
3. V **Authentication → URL Configuration**:
   - **Site URL:** `https://gradko-one.vercel.app`
   - **Redirect URLs:** `https://gradko-one.vercel.app/**` in `http://127.0.0.1:5173/**` (za lokalni razvoj)
4. V **Authentication → Email** vključite potrditev e-pošte in zahteve za gesla (najmanj 8 znakov, velike in male črke, številke ter simboli).

---

## Varnost, številčne omejitve in politika gesel

- **RLS in ločevanje uporabnikov:** Vsaka tabela ima vklopljen Row Level Security z omejitvijo na `auth.uid()` ter preverjanjem lastništva nadrejenih projektov in dnevnih vnosov. Zasebni bucket `site-photos` omogoča dostop izključno do mape `{auth.uid()}/...` prek časovno omejenih podpisanih URL-jev.
- **Politika gesel (registracija in ponastavitev):** najmanj 8 znakov, vsaj 1 velika črka, 1 mala črka, 1 številka in 1 poseben znak, s sprotnim vizualnim indikatorjem.
- **Številčne omejitve (UI + podatkovni sloj + PostgreSQL `CHECK`):**
  - Število delavcev: `0` – `9.999` (samo cela števila)
  - Skupne delovne ure: `0` – `99.999,99` (največ 2 decimalni mesti)
  - Količina materiala: `0,01` – `999.999,99` (največ 2 decimalni mesti)
  - Podpora za decimalno vejico (`,`) in piko (`.`), brez samodejnega zaokroževanja in brez znanstvenega zapisa.

---

## Integracija Gemini API prek Supabase Edge Functions

Funkcija [supabase/functions/generate-project-summary/index.ts](supabase/functions/generate-project-summary/index.ts) (`generate-project-summary`):
1. Na strežniku preveri JWT sejo (`supabase.auth.getUser()`) in lastništvo projekta (`projects.user_id = user.id`).
2. Omeji število zahtev na uporabnika (`5` zahtev na `60` sekund).
3. Programsko izračuna skupne ure, povprečje delavcev in seštevke materialov pred pošiljanjem modelu (brez osebnih podatkov in brez fotografij).
4. Če ni dnevnih vnosov, ne kliče Gemini API.
5. Uporablja do 3 ponovne poskuse (*exponential backoff* `1 s`, `2 s`, `4 s` + naključni zamik) ob začasnih napakah (`429`, `500`, `502`, `503`, `504`) in samodejni preklop na rezervni model.

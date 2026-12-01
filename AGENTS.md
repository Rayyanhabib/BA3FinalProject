# AGENTS.md: BUSA 310 Final Project

Instructions for AI assistants working on this project. Read this before drafting anything. Update it whenever a rule, decision or section status changes.

## 1. Project overview

**Course:** BUSA 310, "From Prediction to Product: Build Your Own Startup" (Fall 2026).
**Team:** Long Pham, May Bui, Muhammad Rayyan Habib, Tra Vo.
**Goal:** Decide whether a predictive tool has a real market and could become a sustainable business. The model is only one part. The grade also depends on market evidence, a business plan and an honest treatment of risk.

### Deliverables
1. **Business Plan Book** (market research, financial projections, risks and ethics). Written as the team's Google Doc; drafts are produced one section at a time in chat.
2. **Working predictive product or prototype** (classification or regression on real-world data).
3. **Final group presentation.**
4. **Individual AI-free writing journal.** Each person writes their own. **Never write, draft, edit or "improve" a journal entry.**

### Schedule
- Nov 17 and Nov 24: in-class discussions and weekly plans
- **Dec 3: final presentations** (the cover page of the book is dated Dec 3, 2026)
- **Dec 9: final deadline**

### Assignment requirements to cover
- **Market research:** supply (existing solutions), demand (evidence from Google Trends, surveys, social media or literature), competitor analysis (why they succeeded or failed, how we differ).
- **Predictive product:** what the model predicts, how well it performs, how customers use it.
- **Business plan:** development and operating budget and how the money is raised; marketing strategy; revenue model; years to profitability; development timeline and milestones.
- **Risks and strategies:** what could cause failure, how we respond, how customer data is protected, AI ethics.

## 2. The business concept (decisions already made)

- **Product:** a mobile app that helps retailers (convenience stores, grocery delis, bakeries) forecast daily demand for freshly prepared food so they waste less and sell out less often.
- **Shopper side:** shoppers find discounted surplus food from nearby stores, reserve and pay in the app, and collect it before closing. Similar in features to Too Good To Go.
- **Donation:** food that still does not sell can be offered to partner charities and food banks. Order of priority: prevent waste (forecast), then sell surplus, then donate.
- **Launch market: Indiana, United States (pilot).** The team decided on 2026-12-01 to launch with the data already in hand, starting with a pilot across Indiana, in U.S. dollars. Specific towns and cities for the pilot are not fixed; the team's Market Research document (Indiana launch-town ranking, pilot and starter lists) is the input.
- **Expansion market: Vietnam and then wider Asia, starting with Ho Chi Minh City.** Three of the four founders are from Vietnam, and the team has family and friends in Ho Chi Minh City but no one working there, so local presence would come from personal contacts and a local hire. Reasons given by the team: many convenience stores and local food businesses already sell fresh food daily, and students and workers seek affordable food late in the evening. These reasons must be backed by sources wherever the book uses them, and the book presents Vietnam as the next phase, not the launch.
- **The model is developed and tested on public data from several countries** (China, the U.S. and Ecuador). The claim is that the *method* carries over to new markets once comparable local store data is collected. **It does not claim that accuracy in Indiana or Vietnam is already proven.** The deployed model was trained on the FreshRetailNet-50K data (China), and the Indiana pilot is where local accuracy will first be measured.
- **No store interviews or pilot diaries** (dropped by the team). Store-specific numbers are assumptions with sources and low/base/high cases, not measurements.
- **Prediction is on the seller side.** The shopper side is a marketplace and does not depend on the model.
- Revenue: retailer subscription plus a commission on shopper purchases; charities pay nothing. Prices are still undecided.
- **Company name (final): Make That Two!** Write it exactly like that, with the exclamation mark. Brand rules are in section 11.

## 3. How to work on the Business Plan Book

### Workflow rules (set by the user)
1. **Write one section at a time.** Do not start the next section until the user approves the current one ("approve"). If they answer something else, resolve it, then ask for approval again.
2. **Do not add analysis on wording, format or graphics after every section.** Add short notes only when something needs the user's attention: an unverified claim, a missing number, a decision, or an assumption.
3. After approval, say which section is next and ask for any input that section needs.
4. Do not repeat content already covered in another section. The user flagged repetition twice. Keep the funding amount, the data-access risk and the milestone list in one main place each, and refer back.
5. The structure is the template in the course handout, adapted (see section 5). Keep the template's prompt questions above each section, in italics, as the user's own draft does.

### Writing style
- Professional, formal, concise prose. Numbered lists with a **bold lead-in** where the template asks several questions (for example "For Retailers:", "For Consumers:").
- **Be creative with wording and vary vocabulary.** These phrases are banned because they became repetitive:
  - "two-sided" and "dual-sided" (say "serves both retailers and shoppers", "both groups", "a network of stores and shoppers")
  - "ready-to-eat meals" (use "fresh food", "freshly prepared food", "prepared food", "surplus meals", "surplus food")
  - "end-of-day" (use "late-day", "near closing time", "before the store closes", "leftover")
  - Also avoid filler such as "seamlessly" and "effectively".
- Avoid "eliminate food waste"; say "reduce". Say "tested" until the cross-market model test is finished, then "validated" with the results beside it.
- Use bracketed placeholders for anything unknown: `[amount]`, `[date]`, `[number]`. The team fills them from the financial template.
- Do not guess pronouns for people. Use names or "they".

### Evidence and sourcing rules
- **Do not assume anything about the Indiana market or the Vietnamese expansion market.** State only what is sourced. Where the team needs a figure, leave a bracket and say what to research. Never use Vietnamese evidence to support a claim about the Indiana launch, or the reverse.
- Cite sources as markdown links. Flag figures that are self-reported by companies ("the company reports") or come from advocacy or sponsored material.
- Report conflicting figures as a range with sources (for example Ho Chi Minh City convenience-store counts differ by source and definition).
- Do not name specific laws, regulators or fees unless found in a source. Mark legal points `[confirm]` for a legal advisor.
- Search results are summaries. Tell the user when the full source was not read.
- Do not claim "no competitor exists in Vietnam". The finding is limited to: no launched Vietnamese surplus-food resale app was found in English and Vietnamese searches. It has not been checked in the app stores.
- For Indiana, competitors that already operate there (surplus-food apps and forecasting tools) must be checked and sourced before the book says how Make That Two! differs. Do not assume the Vietnam finding applies.
- The Gate 2 rule (Dec 3): cut any claim that has no source.

## 4. Section status (Business Plan Book)

**Pivot note (2026-12-01):** every section below was approved when the plan launched in Ho Chi Minh City. With the Indiana-first launch, sections that mention the launch market need a revision, one section at a time with the user's approval: Vision/Mission, Goals and Objectives, Company Background, Internal Analysis, Market Assessment (General Market, Customer Analysis, Industry Analysis, competitors), Marketing Strategy, Production and Resource Needs, Performance Standards, and the Financial Plan (in USD). Treat "Approved" below as "approved before the pivot" for those.

| Section | Status |
|---|---|
| Vision/Mission Statement | Approved |
| Goals and Objectives | Approved (milestone dates and money are placeholders) |
| Key to Success | Approved |
| Company Summary: Objectives, Company Background | Approved (founder roles and milestone results pending) |
| Resources, Facilities and Equipment | Approved |
| Marketing Methods | Approved |
| Management and Organization | Approved (roles and titles are placeholders) |
| Ownership Structure | Approved (legal form and equity split pending) |
| Social Responsibility | Approved |
| Internal Analysis | Approved |
| Products and/or Services | Approved (model results and pricing pending) |
| Market Assessment: General Market, Customer Analysis, Strategic Alternatives | Drafted; accepted by moving on |
| Market Assessment: Industry Analysis and competitor table | Approved (includes Treatsure) |
| Strategic Implementation: Production, Resource Needs, Sourcing/Procurement, Marketing Strategy | Approved |
| **Strategic Implementation: Performance Standards** | **Drafted; awaiting approval** |
| Financial Plan (Financial Projections, Contingency Plan) | Not started. Needs the financial template. |
| Risks and Strategies (failure causes, responses, data protection, AI ethics) | Not started. Required by the assignment; decide where it sits in the book. |
| Executive Summary | Write last. Maximum two pages. Seven headings. |

### Edits already applied across sections
- Donation option added to Products and Services, Goals (For Charities), Company Background, Marketing Methods (alliances), Social Responsibility, and a donation-partner milestone.
- Company Summary "Objectives" should be one sentence about the funding goal only (no retelling of the product).
- The empty template line under the Company Summary heading is dropped.
- Treatsure added to the competitor table and the Industry Analysis.

## 5. Template adaptation

The template was written for agricultural businesses. Handle these questions briefly or replace them:
- Hedging, forward contracting, options, futures: "not applicable", with a one-line reason.
- Crop insurance: replace with professional liability, cyber and product-liability cover (to confirm with an advisor).
- Chemicals, noise, dust, odor: replace with data privacy, food safety, AI ethics, food-waste impact, community involvement.
- Yield, tillage, GPS, commodity organizations: replace with forecast accuracy, uptime, customer savings.
- Family and lifestyle (Internal Analysis): dropped.

## 6. Open decisions and placeholders

- Each founder's role, title, university and background
- Legal form (an Indiana or other U.S. entity for the pilot?) and equity split, vesting
- Funding target, funding sources, debt/equity mix, break-even year, first-year budget by category (in USD)
- Retailer subscription price, shopper commission rate, recommended discount range (the Market Research document has a draft monthly fee range; confirm before using)
- Indiana pilot towns and cities and their order; anchor partner (chain or campus partner); first charity partner
- When to start the Vietnam and Asia expansion, and what evidence would trigger it
- Technology stack (mobile framework, cloud provider, payment partners)
- Milestone dates for pilot, launch and growth
- Model results table and cross-market test results; Indiana and Vietnam survey results

## 7. Research still to verify

### Indiana pilot
- Which surplus-food apps and forecasting tools already operate in Indiana. Check app stores and the Market Research document, and source each one.
- Indiana and U.S. rules on food donation liability, food safety, payments and customer data: confirm from primary texts or an advisor `[confirm]`.
- Indiana market figures (store counts, population, student numbers) from Census, ACS and OpenStreetMap work already in the repository. Cite each one.
- The team's own Indiana shopper survey: confirm whether it exists and its status. A Vietnamese survey has been drafted and sent; it is an expansion signal and does not support Indiana claims.

### Vietnam expansion
- No launched Vietnamese surplus-food resale app: check Apple and Google app stores in Vietnam, and read the Vietnamese-language article on leftover-food apps that could not be opened.
- Ho Chi Minh City store counts: settle on one source and definition.
- Vietnamese legal requirements (Personal Data Protection Law, e-commerce law and its decrees, food-safety and donation rules): confirm from the primary texts or an advisor. No law protects food donors from liability, per policy reviews; verify.
- Self-reported performance claims (Afresh, Winnow, Leanpath, Masan, Yindii): cite as company-reported.
- Late-night shopper survey (60 percent of regular shoppers under 30): confirm the survey date.
- The team's own Vietnam consumer survey (50+ responses, Vietnamese shoppers): drafted and sent; responses not yet analyzed.

## 8. Data and model

- **Task:** regression. Predict units sold per store, item or department and day.
- **Baseline:** same weekday last week. **Metric:** mean absolute error. Report waste and missed-sales effect from the backtest, with method notes.
- **Core data:** FreshRetailNet-50K (China, fresh-food sales; trains the deployed model), Favorita (Ecuador, perishable flag), Dominick's (Chicago deli and bakery sales, in U.S. dollars), plus calendar features (weekday, holidays, paydays). Each dataset is trained and tested separately; there is no transfer test between them yet. Check `README.md` and the model files before quoting any benchmark.
- **Cross-market test:** train on one dataset, test on another. This is the main evidence that the method is market-independent, and it is not finished.
- **Market data:** use Indiana sources for the pilot (Census and ACS work already in the repository, OpenStreetMap, the Market Research document). Vietnamese sources (statistics office, OpenStreetMap for Ho Chi Minh City, Google Trends for Vietnam) support the expansion section only.
- **Scope for Dec 3:** a working model plus a working web app (store, shopper and charity sides) that runs on sample data. The Indiana pilot is a plan. Vietnam and Asia are the roadmap, not built features.
- Be upfront in all writing that the model was trained on public data from other places, that Dominick's is Chicago data, and that accuracy in Indiana has not been measured. The data proves the method, not local accuracy.
- The web app's sample stores and prices are fictional. Never present sample numbers as results.

## 9. Repository rules (from the team's Git guide)

- **Every change must be reviewed in a pull request before it reaches `main`.** No exceptions, including small edits to this file, documentation and data.
- Never work directly on `main`, and never push to `main`. Work on a branch, push the branch, and open a pull request with a clear title and description.
- **Always work on a branch, never on `main`.** Before creating a new branch, check `git branch` for an open branch with the same goal, and use it. Bundle related changes into one branch and one pull request, with each logical change as its own commit. Create a new branch only for unrelated work, or when the work needs a different base. Start from an up-to-date `main`, and name the branch using the standard in section 10.
- A teammate other than the author must review and approve the pull request. Assistants never approve or merge a pull request, and never merge on the author's behalf.
- Do not commit, push or open pull requests unless the user asks.
- If review requests changes, add new commits to the same branch. Do not force-push or open a replacement pull request.
- GitHub rejects files over 100 MB. Share large datasets by link.
- Prefer CSV to Excel. Keep raw data untouched and put cleaned data in a separate file.
- Never commit passwords, API keys or personal data.
- Do not rename or move shared files without telling the team.
- Never run `git push --force` or `git reset --hard` unless the user explicitly asks.

## 10. Git naming standard

### Branches

Name every branch `<type>/<description>`.

| Type | Use it for |
|---|---|
| `feat` | A new feature, model or analysis |
| `fix` | A bug fix |
| `docs` | Documentation only (README, data dictionary, this file) |
| `refactor` | Restructuring code or folders without changing behavior |
| `test` | Adding or changing tests |
| `chore` | Maintenance: cleanup, configuration, dependencies, handling of data files |

- **Description:** a few lowercase words joined by hyphens. Keep it short and specific.
- **Do not** put a personal name (yours or a teammate's) or a tool name in a branch name.
- Use one branch per goal, with related changes bundled together, created from an up-to-date `main`.
- Good: `fix/csv-table-reader`, `chore/untrack-data-files`, `docs/data-dictionary`
- Bad: `may-convert-processed-to-csv`, `my-changes`, `fix`, `new_branch_2`
- Branches created before this standard, or already open in a pull request, keep their names. Do not rename a branch that is on GitHub.

### Commits and pull requests

Write commit messages as `<type>: <description>`, with the same types as branches.

- Write the description in lowercase and in the imperative mood ("add", "fix", "remove"), under 72 characters.
- Make one logical change per commit.
- Good: `fix: read processed tables from csv with parquet fallback`, `docs: add data dictionary`
- Bad: `stuff`, `update`, `asdf`, `final final v2`
- Give a pull request a title in the same format, for example `chore: stop tracking raw and processed data`.

## 11. Brand (approved 2026-12-01)

Use these in the web app, the deck and the book's graphics. Do not add other colors.

- **Name:** Make That Two! **Brand words:** Playful, Approachable, Warmhearted. **Slogan:** "Good for your wallet, great for the planet."
- **Fonts:** Playpen Sans for nearly everything; Playwrite US Modern only for short taglines and notes.
- **Logo:** stacked wordmark, "Make" over a small tilted yellow "That" sticker over "Two!" with an orange exclamation mark and a wavy pink underline. App icon: two overlapping circles.
- **Role colors** (two colors plus a deep shade for text; ink text on every colored fill):
  - Shopper: Tangerine `#FF7A45`, Bubblegum `#FFB8C8`, Paprika `#B93A14`
  - Store: Leaf `#3CC47C`, Sunny `#FFDE7A`, Pine `#176B43`
  - Charity: Grape `#9D82FF`, Lilac `#E2D8FF`, Plum `#4F36A8`
  - Shared: the page background and cards are white `#FFFFFF` (cream `#FBF6EE` is only a soft tint for skeletons and grouped fills), Ink `#1B1714`, Heads-up red `#D92D20` for "Only N left"
- **Shapes:** 8-pointed and 9-pointed stars only. A card's discount is a tilted 8-point star sticker at the top right.
- **Cards:** the same fixed slots in every role (photo, name, shop, reserved warning row, price on the left, add button bottom right). Short text, few buttons, motion only where it matters.
- **Never show** "demo data", "student prototype" or "made-up data" labels in the app. Say it in the presentation instead.
- **No limits or accuracy disclaimers on the website** (no limits page, no "not proven" or "not measured" notes). The team decided these belong in the presentation and the Business Plan Book, where they stay required (see sections 2 and 8).

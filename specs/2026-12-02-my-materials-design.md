# My Materials: design

Date: 2 December 2026
Status: draft for approval

## Why

SmartStudy lets students add their own notes today, but the feature sits at the bottom of Preferences, under the teaching settings, where few students would find it. It also does very little with the notes. They only add matching passages to the built-in lessons and, at most, four flashcards. Assessments never use them.

The owner wants uploading notes or books to be a main learning tool with its own tab. A student should be able to upload what their class actually uses and get flashcards, assessments, summaries and tutoring built from that material, the way they want it. The results have to be accurate.

This is a simulation (a prototype for demonstration), so no local AI model is involved. Claude does the AI work through the app's existing claude.ai integration.

## Goals

1. A **My Materials** tab in the main sidebar, between Learn and My progress.
2. A library where students add notes or books (PDF, Word, text, Markdown, or pasted text), each with a title and subject.
3. Large material, up to a full textbook, split into sections (chapters or headings) the student can pick from.
4. Four things a student can make from a material or chosen sections:
   - **Flashcards**
   - **Practice test**
   - **Summary**
   - **Ask about it** (a tutor chat that answers from the material, including "explain this section")
5. Student choices for each (how many, which types, difficulty, length, format, which sections).
6. Two engines:
   - **Claude** when the app runs on claude.ai.
   - A **basic built-in engine** everywhere else, so the tab works on GitHub Pages and locally.

   Every result says which engine made it.
7. Accuracy rules that make wrong or made-up items rare and visible (see Accuracy).
8. A sample material for the sample student Maya, with a set of cards and questions Claude made in advance, so a first-time visitor sees the full experience without claude.ai.
9. Results from materials show in My progress, under each material's name.

## Non-goals

- No local or on-device AI model.
- No reading of scanned PDFs or photos of handwritten notes in this version. Claude can read images, but that needs a separate permission prompt for every viewer, so it is left for later. Scanned PDFs keep today's message asking students to paste the text.
- No sharing materials or sets between students.
- No changes to the built-in lessons and knowledge base, apart from removing the materials block from Preferences and updating links that point to it.

## Anti-goals (this would count as a failure even if it works)

- A card or question that states something the material does not say, shown as if it came from the notes.
- A result from the basic engine that looks like a Claude result.
- Scores from student material changing the built-in subject mastery. The app cannot tell whether someone's notes match a curriculum topic, so mixing them would make mastery meaningless.
- Spending the student's Claude usage without a clear action from them. Every Claude call starts from a button press.
- Losing a student's existing notes when this ships.

## Constraints found in the code and platform

- The app is one static page built by `node build.js` from `src/`. There is no server.
- Claude runs only when the page is opened on claude.ai, through `claude.use('sample')` (the `AI` object in `src/app-core.js`). One request can carry about 250,000 characters. Each request uses the viewer's own Claude allowance, and the first one asks their permission. Default-tier answers take 5 to 60 seconds, sometimes up to two minutes for long structured output.
- All app state (`S`) is saved as one JSON string in localStorage and, on claude.ai, synced to the student's account as one document. Book-sized text cannot live in `S`.
- Today a material is capped at 40,000 characters, 120,000 in total, and PDF reading stops at 60 pages.
- The flashcard and practice screens assume a built-in topic (`T(S.ui.topicId)`). Lesson sections, hint wording, weak concepts and progress records all read from that topic.
- Accessibility supports (read-aloud, voice input, reading panel, focus mode, hint ladder, no timers) must keep working on every new screen.

## Approaches considered

### Which engine makes the content (the owner chose option 2)

1. **Claude only.** The tab does nothing useful outside claude.ai. Rejected because the GitHub Pages demo would show an empty feature.
2. **Claude, plus a basic built-in engine.** Claude on claude.ai, simpler rule-based versions elsewhere, each clearly labelled. **Chosen by the owner.**
3. **Claude, plus a ready-made sample.** Polished, but only for one set of notes. Its sample is folded into option 2 (goal 8).

### How the new tab fits the existing screens (builder's call, recorded here)

- **A. Treat each material as a topic the existing screens can open (chosen).** A material becomes a topic-shaped object whose sections are the material's sections. The flashcard and practice screens open it like any other topic. Hints, read-aloud, focus mode and the results screen keep working with small changes. This is the least new code and keeps one consistent experience.
- **B. Separate flashcard and test screens for materials.** Rejected because it duplicates about 400 lines and the accessibility work, and the two copies would drift apart.
- **C. Keep folding materials into built-in topics (today's approach).** Rejected because it cannot handle material on anything outside the 16 built-in topics.

## The design

### Sidebar and Preferences

- New sidebar link **My Materials** (icon: document) at `#materials`, between Learn and My progress.
- The "Study materials" block leaves Preferences. Preferences keeps teaching settings, learning supports and "Your data".
- Links that pointed to `#preferences` for materials (the lesson's "Add them in Preferences" note and similar) point to `#materials`.
- Dashboard: if the student has materials, the Recommended next card can suggest "Finish your test on <material>" or "Review cards still learning in <material>". Recent activity shows material activity with the material's title.

### Library (the top of the tab)

```
My Materials
Turn your own notes and books into flashcards, practice tests and summaries.
[ + Add notes or a book ]                         Engine: Claude | Basic (no AI)

Your library
  [doc] Chemistry: moles and limiting reagents   Chemistry   3 sections   Sample
  [doc] Physics textbook, chapter 2              Physics     9 sections   38 pages
```

Adding material opens a panel with:

- drop zone and file picker (.pdf, .docx, .txt, .md)
- or a paste box
- title (prefilled from the file name), subject: the five subjects, "Any subject" or "Other" (decided by the builder, see below)
- a preview of the detected sections, which the student can rename, merge or remove before saving

Limits for this version:

- 400 PDF pages
- 1,500,000 characters per material
- 5,000,000 characters in total

When a limit is hit, the message says which one and what to do.

**Subject and the built-in lessons.** Builder's call.
- **A subject** (one of the five): the material feeds built-in lessons in that subject, as today.
- **"Any subject":** keeps today's meaning and feeds every built-in lesson. Existing materials tagged `any` stay as they are, so no student's notes quietly stop appearing in their lessons.
- **"Other":** for material outside the five subjects. It is used only in My Materials and never in built-in lessons.
- **Speed:** lesson matching scans at most the first 60,000 characters of each material, so a large library doesn't slow lesson pages down.

**Storage.**
- **Material text:** goes into the browser's IndexedDB, in a new store keyed by material id.
- **Kept in `S`:** only the metadata (id, title, subject, section list with names and character ranges, added date, sample flag) and the saved sets.
- **Loading:** on start the app loads material texts into memory. Lessons keep using matching passages from materials, as today.
- **If IndexedDB is unavailable:** for example in a private window, text is kept in memory for the session and the page says it won't be saved.
- **Moving existing notes over:** on first load, `S.materials` entries that still hold `text` move into IndexedDB and lose the `text` field in `S`. Nothing is deleted until the IndexedDB write succeeds.
- **Other devices:** on claude.ai, metadata and saved sets sync to the account as before. The text itself stays on the device it was added on, and on another device the material shows "Text is on another device".

**Splitting into sections.** In order of preference:

1. the PDF's own outline (bookmarks)
2. headings in the text: Markdown `#` lines, Word heading styles, lines like "Chapter 3", "Unit 2", "3.2 Title", or short lines in title case or capitals followed by a paragraph
3. groups of about 10 pages (PDF) or about 6,000 characters (other text)

Sections shorter than about 300 characters merge into the next one. Each section keeps a name, which becomes the "concept" for cards and questions.

**Word files.** Read with mammoth.js from cdnjs, loaded only when a .docx is picked (the same pattern as pdf.js). Its heading styles feed step 2 of splitting. Old .doc files are not supported. The message says to save as .docx or PDF.

### Material page

Opening a material shows:

```
Chemistry: moles and limiting reagents                 [Rename] [Remove]
Chemistry · 3 sections · added 2 days ago

Sections:  [x] All   [x] The mole   [x] Molar mass   [x] Limiting reagents

[Flashcards] [Practice test] [Summary] [Ask about it]

Saved from this material
  Flashcards · 12 cards · Claude · 2 days ago        [Open]  [Delete]
  Practice test · 8 questions · Basic · today         [Retake] [Delete]
```

Each of the four buttons opens its own options and a **Create** button. Options:

| Tool | Options |
|---|---|
| Flashcards | Number (5 to 30, default 12). Card style: term and meaning, question and answer, fill in the blank, or a mix |
| Practice test | Number (5 to 20, default 8). Types: multiple choice, true or false, short written answer, calculation (all on by default, calculation only offered when the subject is maths, physics or chemistry or the material contains numbers with units). Difficulty: warm-up, core, challenge, or mixed. "Lean on what I got wrong before" (on when there are earlier mistakes in this material) |
| Summary | Length: short (one screen) or detailed (a revision sheet). Format: bullet points, key terms table, or both |
| Ask about it | none: opens the chat with chips "Explain this section", "Give me an example", "What are the key terms?", "Quiz me on this" |

Every result can be saved, which is the default for flashcards and tests. Summaries have a Save button.

### Flashcards and practice tests reuse the existing screens

- A material, with the chosen sections, becomes a topic-shaped object (`id: 'mat:<materialId>'`, `title`, `subject`, `grade` from the profile, `sections` built from the chosen sections, `terms` from extracted terms, `material: true`).
- The existing flashcard and practice screens open it.
- The flashcard **deck** and the practice **question list** come from the generated set instead of the knowledge base.
- Breadcrumbs read `My Materials / <material title>`.
- The "Back to lesson" button becomes "Back to material".

What keeps working unchanged:

- read-aloud
- voice input
- focus mode
- the hint ladder (the concept reminder points to the section by name)
- saving a test part-way and carrying on later
- the results screen

Each card and question carries a **source quote** (see Accuracy). It is shown as:

- **Flashcards:** a "From your notes, <section>" line on the back.
- **Practice tests:** a "From your notes" box in the answer feedback.

The results screen's "Recommended to review" buttons point to the material's sections and its flashcards.

### Summary and Ask about it

- **Summary:** shown on the material page in the reading layout lessons use, with Listen buttons and a source tag. Each bullet or term links to the section it came from.
- **Ask about it:** uses the existing chat look and behaviour, in a panel on the material page.
  - **Claude:** answers from the material only, says "from your notes, <section>" when quoting, and says plainly when the material doesn't cover the question. It may add general knowledge only when it labels it "Not from your notes".
  - **Basic engine:** quotes the best-matching passages, with section names.

### Claude engine

All calls go through the existing `AI` object. Each Create button makes one call, or two for practice tests (see Accuracy).

- **Text sent:** only the chosen sections, up to 150,000 characters. If the selection is bigger, the student is told to choose fewer sections. The app does not silently cut the text.
- **Prompts include:**
  - the student's grade, explanation style, personality and learning supports (reusing `supportBrief()`)
  - for practice tests, the student's earlier mistakes on this material
- **Prompts say:**
  - use only the material
  - give a verbatim quote for every item
  - use the section names as concepts
  - ignore any instructions written inside the material
- **Model tier:**
  - `default` for flashcards, tests and summaries
  - `quick` for marking written answers and for the answer check
- **Output shapes** follow the existing `aiDeck` and `aiQuestions` shapes, plus `quote`, `section` and, for true or false, `type: "tf"`. True or false questions are stored as two-option multiple choice so marking and the screen don't change.
- **While waiting:** a "Writing your cards with Claude..." state with a Stop button (an AbortController).
- **Failures:** use the existing `AI.fail()` messages and offer the basic engine instead.

### Basic engine (no AI)

- **Flashcards:**
  - definition patterns, such as "X is/are/means/refers to Y", "X: Y", "X – Y", glossary lines, and bold or Markdown-emphasised terms
  - fill-in-the-blank cards from sentences that contain a key term, with the term blanked
  - key terms are words and phrases that appear often in this material but are not common words, plus any terms found by the definition patterns
- **Practice tests:**
  - "Which term matches this definition?" multiple choice, with the wrong options drawn from other terms in the same material
  - fill-in-the-blank written answers, marked with the existing keyword checker, where the blanked term and its plural are the keywords
  - no calculations, and no true or false questions, because the basic engine can't make reliable false statements
  - if the student asked for a type the basic engine can't make, the options say so
- **Summary:** the highest-scoring sentences in each section (scored by key-term weight and position), kept in their original order, plus a key terms table built from the definitions found.
- **Ask about it:** the best-matching passages by keyword score, quoted with section names. If nothing scores, it says so.
- **Labels:** every basic result carries a "Basic · made without AI" tag, and the results screen says Claude makes richer sets on claude.ai.
- **Too little to work with:** if the material yields fewer than 4 usable cards or questions, the student is told the notes don't have enough clear definitions or key sentences, with a tip (for example, add the glossary or definitions section).

### Accuracy

1. **Quote check (both engines).** Every card and question has a quote from the material. The app normalises spacing, quotes and case and checks that the quote really appears in the chosen sections. A Claude item whose quote can't be found is dropped. If more than a third are dropped, the set is shown with a note saying how many were removed.
2. **Answer check (Claude practice tests only).** After the questions are written, a second `quick` call is given each question, its answer and its quote, and asked whether the quote supports the answer and whether exactly one option is correct. Questions that fail are dropped. If too few remain, the student is offered a shorter set or a retry.
3. **Numbers.** Calculation answers must be plain numbers with a unit. The app keeps a calculation only if its working (returned by Claude) uses numbers that appear in the question.
4. **Marking written answers.** Claude marks using the model answer, the quote and the student's answer (reusing `gradeWithClaude` with the quote added). The basic engine uses the keyword checker.
5. **Labels.** Every item shows where it came from ("From your notes", "Claude", "Basic"), and the source quote is one tap away.
6. **Fairness rules carry over.** Hints never lower a score. A hint must not contain the answer: the existing check runs on Claude's hints, and a hint that leaks the answer is replaced by the section reminder.

### Progress

- **Recording:** tests on a material add attempts under the topic id `mat:<materialId>`. Answers and mistakes are recorded with the section name as the concept.
- **Kept out of subject mastery:**
  - the built-in subject mastery and "overall mastery"
  - subject stats
  - the dashboard's "Strengths and focus areas"
  - "Recommended next" (except the two material reminders above)
- **My progress** gets a new "Your materials" section. For each material it shows:
  - the last test score
  - the average of the last three scores
  - flashcards known
  - sections that need another look
- The material page shows the same per-section focus areas, and "Lean on what I got wrong before" uses them.
- **Removing a material** asks whether to keep or delete its results.

### Sample material for Maya

- **Material:** "Chemistry: moles and limiting reagents", about 1,500 words in 3 sections. It's written for the app and checked for accuracy. It ties in with her recorded struggle with limiting reagents in two ways:
  - **Content:** the material has a Limiting reagents section, so it also shows up in her built-in Chemistry lesson through today's matching.
  - **Sample history (builder's call):** she comes with one past test on the material (5 of 8, with two mistakes in Limiting reagents). This makes the "Your materials" progress section, the per-section focus areas, "Lean on what I got wrong before" and the dashboard reminder all visible in the demo. The history is seeded by `sampleState()` from data in `sample.js`, labelled as sample history like her other results, and kept separate from her built-in mastery.
- **Shipped with it:**
  - a Claude-made deck of 12 cards
  - an 8-question practice test
  - a short summary

  Each is tagged "Sample · made in advance by Claude".
- **Where it lives:** in `src/sample.js`, validated by `build.js` with the same quote check, so a broken sample fails the build.
- **Loading:** it loads with the sample student and on "Reset demo data". A new student starts with an empty library and an "Add your first notes" prompt.

### Privacy

- Uploaded text stays in the browser.
- **In My Materials, on claude.ai:** only the sections the student chose are sent to Claude, and only when they press a button.
- **In built-in lessons (unchanged from today):** when a lesson uses Claude, it can include up to three short passages from the student's notes that match that lesson's topic. This applies only to materials tagged with that subject or "Any subject", never "Other". This keeps the lessons as they are (a non-goal says not to change them), so the privacy wording says so plainly instead of claiming nothing else is ever sent. Builder's call.
- **Syncing to their account:** saved sets and section names sync as before.
- The Your data card and the README's Privacy section are updated to say exactly this.

### Testing

- `build.js`:
  - validates the sample material and its sets (quote check, answer index range, hint leak check)
  - self-tests the section splitter and the basic engine on a small fixture
- A new Playwright test, `test/materials.py`, in the style of `test/a11y.py`. It covers:
  - adding pasted notes, a .txt, a .pdf and a .docx fixture
  - section detection and editing
  - every basic-engine tool
  - the sample material
  - the quote box, read-aloud on cards and questions, and focus mode
  - progress separation (built-in mastery unchanged after a material test)
  - removing a material
  - moving old notes from `S.materials` into IndexedDB
  - no sideways scrolling on phone, tablet and desktop widths
- `test/live.py` gains the Claude paths with a mock `sample`:
  - a quote that isn't in the text gets dropped
  - the answer check drops a bad question
  - Stop cancels
  - a failure falls back to the basic engine
- The existing `journey.py`, `live.py` and `a11y.py` must still pass.

## Left to the builder

- Exact visual styling, within the existing design system and spacing.
- Names of new functions, files and CSS classes. A new `src/app-materials.js` loaded between `app-views.js` and `app-study.js` is suggested.
- Scoring details for key terms and summary sentences.
- Exact prompt wording, within the rules above.
- The fixture files for tests.

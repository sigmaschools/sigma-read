import assert from "node:assert/strict";
import { gradeToReadingLevel } from "./grade-to-level";
import { personChanges, personFromNote, profileFromNote, readingStartGrade, startingGrade } from "./compass-onboarding";

const student = (labels: string[], grade?: string) => ({
  id: "0b5e3c1a-2f4d-4e6a-9b7c-1d2e3f4a5b6c",
  name: "A test learner",
  grade,
  interests: labels.map((label) => ({ topic: label.toLowerCase(), label, words: [] })),
});

{
  assert.deepEqual(profileFromNote(student(["Volcanoes", "Soccer", "Drawing"]))?.interests, ["Volcanoes", "Soccer", "Drawing"]);
  assert.equal(profileFromNote(student(["Volcanoes", "Soccer"])), null, "fewer than three: the chat still runs");
  assert.equal(profileFromNote(student(["Volcanoes", "volcanoes", "Soccer"])), null, "duplicates do not count twice");
  assert.equal(profileFromNote({ id: "x", name: "y" }), null, "no interests at all");
  console.log("✅ profileFromNote");
}

{
  assert.equal(startingGrade(4, student([], "5")), 5, "Compass owns the grade, so its grade wins");
  assert.equal(startingGrade(null, student([], "5")), 5);
  assert.equal(startingGrade(4, student([])), 4, "a note without a grade keeps the one on the row");
  assert.equal(startingGrade(null, student([])), null);
  console.log("✅ startingGrade");
}

{
  const placed = (source: string, grade: string, subject = "reading") => ({ ...student([], "5"), placements: [{ subject, grade, source }] });
  assert.equal(readingStartGrade(null, placed("test", "3")), 3, "an outside test placed this grade 5 student at grade 3 in reading");
  assert.equal(readingStartGrade(null, placed("diagnostic", "7")), 7);
  assert.equal(readingStartGrade(null, placed("grade", "4")), 5, "a placement by grade adds nothing to the grade");
  assert.equal(readingStartGrade(null, placed("test", "2", "math")), 5, "a math placement says nothing about reading");
  assert.equal(readingStartGrade(null, placed("test", "K")), 0);
  // A kindergarten placement starts at the lowest level, never at the no-grade default above it
  assert.equal(gradeToReadingLevel(readingStartGrade(null, { ...placed("test", "K"), grade: "2" })), 1);
  assert.equal(gradeToReadingLevel(readingStartGrade(null, student([], "2"))), 1);
  assert.equal(gradeToReadingLevel(null), 2, "no grade at all: the default");
  // A placement grade that is not text, or not a whole grade, falls through to the note's grade
  for (const bad of [3, "1e3", " ", "-1", "HS", null, []]) {
    const note = { ...student([], "5"), placements: [{ subject: "reading", source: "test", grade: bad as never }] };
    assert.equal(readingStartGrade(null, note), 5, JSON.stringify(bad));
  }
  assert.equal(readingStartGrade(null, { ...student([], "5"), placements: [null as never, { subject: "reading", source: "test", grade: "3" }] }), 3, "a null entry is skipped");
  assert.equal(readingStartGrade(4, student([])), 4, "no placements: the grade, as before");
  assert.equal(readingStartGrade(null, { ...student([], "5"), placements: "nonsense" as never }), 5, "a malformed field is ignored");
  console.log("✅ readingStartGrade");
}

{
  // Who the student is comes from the note: the row keeps the name and grade as the note last gave them
  assert.deepEqual(personFromNote(student([], "5")), { name: "A test learner", gradeLevel: 5 });
  assert.deepEqual(personFromNote({ id: "x", name: "  Ada  " }), { name: "Ada", gradeLevel: null });
  assert.deepEqual(personFromNote({ id: "x", name: "K".repeat(300), grade: "K" }), { name: "K".repeat(100), gradeLevel: 0 });
  assert.deepEqual(personFromNote({ id: "x", name: "" }), { name: "Student", gradeLevel: null }, "a note with no usable name still makes a row");
  assert.deepEqual(personFromNote({ id: "x", name: 7 as unknown as string }), { name: "Student", gradeLevel: null });
  console.log("✅ personFromNote");
}

{
  const row = { name: "Ada", gradeLevel: 4 };
  assert.deepEqual(personChanges(row, { id: "x", name: "Ada", grade: "4" }), null, "nothing to write when nothing changed");
  assert.deepEqual(personChanges(row, { id: "x", name: "Ada L", grade: "5" }), { name: "Ada L", gradeLevel: 5 });
  assert.deepEqual(personChanges(row, { id: "x", name: "Ada" }), null, "a note without a grade does not clear the grade");
  assert.deepEqual(personChanges(row, { id: "x", name: "" }), null, "a note without a name does not rename the student");
  console.log("✅ personChanges");
}

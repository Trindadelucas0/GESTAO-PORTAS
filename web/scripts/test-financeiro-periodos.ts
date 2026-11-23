import assert from "node:assert/strict";
import { addMonthsClamped, dateKey, parseDateKey, periodRange } from "../src/lib/financeiro";

const fallback = new Date(2026, 10, 23, 15, 30);

assert.equal(dateKey(parseDateKey("2026-11-05", fallback)), "2026-11-05");
assert.equal(dateKey(parseDateKey("2026-02-30", fallback)), "2026-11-23");
assert.equal(dateKey(parseDateKey("texto-invalido", fallback)), "2026-11-23");

assert.equal(dateKey(addMonthsClamped(new Date(2024, 0, 31), 1)), "2024-02-29");
assert.equal(dateKey(addMonthsClamped(new Date(2026, 2, 31), -1)), "2026-02-28");

const day = periodRange("dia", new Date(2026, 10, 23));
assert.equal(dateKey(day.start), "2026-11-23");
assert.equal(dateKey(day.end), "2026-11-23");

const week = periodRange("semana", new Date(2026, 10, 25));
assert.equal(dateKey(week.start), "2026-11-23");
assert.equal(dateKey(week.end), "2026-11-29");

const sundayWeek = periodRange("semana", new Date(2026, 10, 29));
assert.equal(dateKey(sundayWeek.start), "2026-11-23");
assert.equal(dateKey(sundayWeek.end), "2026-11-29");

const month = periodRange("mes", new Date(2024, 1, 15));
assert.equal(dateKey(month.start), "2024-02-01");
assert.equal(dateKey(month.end), "2024-02-29");

console.log("Períodos financeiros validados com sucesso.");

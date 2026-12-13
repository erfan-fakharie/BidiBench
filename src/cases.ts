// A leading @ sends a key. Other strings are committed text.
export const cases: [string, "rtl" | "ltr", string[], string][] = [
  ["Switch to Latin", "rtl", ["نصب ", "React"], "نصب React"],
  ["Switch to Persian", "ltr", ["Hello ", "دنیا"], "Hello دنیا"],
  [
    "Persian digits",
    "rtl",
    ["نسخه ", "v2.1", "، شماره ۴۲"],
    "نسخه v2.1، شماره ۴۲",
  ],
  [
    "Persian question mark",
    "rtl",
    ["آیا API", " آماده است", "؟"],
    "آیا API آماده است؟",
  ],
  [
    "Zero-width non-joiner",
    "rtl",
    ["من Git را می", "\u200c", "بینم"],
    "من Git را می‌بینم",
  ],
  ["Nested punctuation", "ltr", ["run(", '"سلام"', ");"], 'run("سلام");'],
  ["Remove Latin suffix", "rtl", ["کد JSx", "@Backspace"], "کد JS"],
  ["Remove Persian suffix", "ltr", ["ID سلامم", "@Backspace"], "ID سلام"],
  ["Delete emoji cluster", "rtl", ["سلام AI🚀", "@Backspace"], "سلام AI"],
  ["Replace all", "ltr", ["old متن", "@Control+a", "جدید new"], "جدید new"],
  [
    "Split paragraph",
    "rtl",
    ["نصب npm", "@Enter", "اجرا run"],
    "نصب npm\nاجرا run",
  ],
  [
    "Join paragraphs",
    "ltr",
    ["Hello سلام", "@Enter", "@Backspace", "!"],
    "Hello سلام!",
  ],
  ["Undo insert", "rtl", ["سلام Git", "@Control+z"], ""],
  ["Redo insert", "ltr", ["Git سلام", "@Control+z", "@Control+y"], "Git سلام"],
  [
    "Visual right in Persian",
    "rtl",
    ["API سلام", "@ArrowRight", "|"],
    "API سلا|م",
  ],
  ["Visual left in Latin", "ltr", ["سلام API", "@ArrowLeft", "|"], "سلام AP|I"],
  [
    "Replace RTL selection",
    "rtl",
    ["API سلام", "@Shift+ArrowRight", "X"],
    "API سلاX",
  ],
  [
    "Replace LTR selection",
    "ltr",
    ["سلام API", "@Shift+ArrowLeft", "ی"],
    "سلام APی",
  ],
  [
    "Forward delete RTL",
    "rtl",
    ["API سلام", "@ArrowRight", "@Delete"],
    "API سلا",
  ],
  [
    "Cross script boundary",
    "ltr",
    ["ID سلامA", "@ArrowLeft", "@ArrowLeft", "|"],
    "ID س|لامA",
  ],
];

// The same operations across scripts expose script-specific behavior.
for (const [word, digit, accent] of [
  ["درود", "۴۲", "کِتاب"],
  ["مرحبا", "٤٢", "قَلَم"],
  ["שלום", "42", "שָׁלוֹם"],
]) {
  const first = word.slice(0, 1),
    rest = word.slice(1),
    prefix = word.slice(0, -1);
  cases.push(
    ["Interleaved runs", "rtl", [word, " API ", word], word + " API " + word],
    [
      "Identifier with digits",
      "ltr",
      ["id=", digit, "-", word],
      "id=" + digit + "-" + word,
    ],
    ["Combining marks", "rtl", [accent, " v1"], accent + " v1"],
    [
      "Remove separator",
      "ltr",
      [word + "/", "@Backspace", "-v2"],
      word + "-v2",
    ],
    ["Append after emoji", "rtl", ["Go 🚀", word], "Go 🚀" + word],
    [
      "Select all and delete",
      "ltr",
      [word + " URL", "@Control+a", "@Backspace"],
      "",
    ],
    [
      "Replace with marked text",
      "rtl",
      ["x " + word, "@Control+a", accent],
      accent,
    ],
    [
      "Split twice",
      "ltr",
      ["A", "@Enter", word, "@Enter", "B"],
      "A\n" + word + "\nB",
    ],
    [
      "Merge after break",
      "rtl",
      [word, "@Enter", "@Backspace", " API"],
      word + " API",
    ],
    [
      "Undo replacement",
      "ltr",
      ["id " + word, "@Control+a", "@Backspace", "@Control+z"],
      "id " + word,
    ],
    [
      "Delete backwards twice",
      "rtl",
      [word + "12", "@Backspace", "@Backspace"],
      word,
    ],
    [
      "Replace last two Latin characters",
      "ltr",
      [word + " ABC", "@Shift+ArrowLeft", "@Shift+ArrowLeft", "!"],
      word + " A!",
    ],
    [
      "Two visual steps right",
      "rtl",
      [word, "@ArrowRight", "@ArrowRight", "|"],
      word.slice(0, -2) + "|" + word.slice(-2),
    ],
    [
      "Insert between RTL letters",
      "rtl",
      [first, rest, "@ArrowRight", "-"],
      prefix + "-" + word.slice(-1),
    ],
    ["Forward deletion at end", "ltr", [word + " X", "@Delete"], word + " X"],
    [
      "Insert before Latin suffix",
      "ltr",
      [word + " v2", "@ArrowLeft", "@ArrowLeft", "new-"],
      word + " new-v2",
    ],
    [
      "Backspace after movement",
      "rtl",
      [word, "@ArrowRight", "@Backspace"],
      word.slice(0, -2) + word.slice(-1),
    ],
    [
      "Collapse RTL selection",
      "rtl",
      [word, "@Shift+ArrowRight", "@ArrowLeft", "!"],
      word + "!",
    ],
    [
      "Replace second line",
      "ltr",
      [word, "@Enter", "AB", "@Shift+ArrowLeft", "X"],
      word + "\nAX",
    ],
    [
      "Navigate up to short line",
      "ltr",
      ["X", "@Enter", word + " ABC", "@ArrowUp", "!"],
      "X!\n" + word + " ABC",
    ],
  );
}
cases.push(
  [
    "Three scripts",
    "rtl",
    ["فارسی ", "عربي ", "עברית", " OK"],
    "فارسی عربي עברית OK",
  ],
  [
    "Mixed currencies",
    "ltr",
    ["$42 / ", "۴۲ ریال", " / ₪42"],
    "$42 / ۴۲ ریال / ₪42",
  ],
  [
    "URL query",
    "ltr",
    ["https://example.org/?q=", "سلام", "&n=2"],
    "https://example.org/?q=سلام&n=2",
  ],
  [
    "Email punctuation",
    "rtl",
    ["ایمیل: ", "a@example.org", "؛ تمام"],
    "ایمیل: a@example.org؛ تمام",
  ],
  [
    "Inline code",
    "rtl",
    ["دستور ", "`npm ci`", " را بزن"],
    "دستور `npm ci` را بزن",
  ],
  ["File path", "ltr", ["src/", "שלום", "/index.ts"], "src/שלום/index.ts"],
  ["Parentheses", "rtl", ["نتیجه (", "v3.0", "): درست"], "نتیجه (v3.0): درست"],
  [
    "Isolated Latin",
    "rtl",
    ["قبل ", "\u2066ABC\u2069", " بعد"],
    "قبل \u2066ABC\u2069 بعد",
  ],
  [
    "Isolated Hebrew",
    "ltr",
    ["a ", "\u2067שלום\u2069", " b"],
    "a \u2067שלום\u2069 b",
  ],
  ["Arabic letter mark", "ltr", ["id:", "\u061c-٤٢"], "id:\u061c-٤٢"],
  [
    "Persian joiner deletion",
    "rtl",
    ["می\u200c", "@Backspace", " روم"],
    "می روم",
  ],
  ["Combining vowel deletion", "rtl", ["API بَ", "@Backspace"], "API ب"],
  ["Hebrew punctuation", "rtl", ["צה", "״", "ל ID"], "צה״ל ID"],
  ["Arabic comma", "rtl", ["مرحبا،", " API", "؟"], "مرحبا، API؟"],
  ["RTL flag deletion", "rtl", ["کد 🇮🇷", "@Backspace"], "کد "],
  ["Emoji ZWJ deletion", "ltr", ["Dev سلام👩‍💻", "@Backspace"], "Dev سلام"],
  [
    "Reverse languages",
    "ltr",
    ["Hello دنیا", "@Control+a", "دنیا Hello"],
    "دنیا Hello",
  ],
  [
    "Blank middle paragraph",
    "rtl",
    ["سلام", "@Enter", "@Enter", "שלום"],
    "سلام\n\nשלום",
  ],
  [
    "Whole document selection",
    "ltr",
    ["API", "@Enter", "سلام", "@Control+a", "مرحبا"],
    "مرحبا",
  ],
  [
    "Multi-line undo",
    "rtl",
    ["سلام", "@Enter", "ABC", "@Control+a", "@Backspace", "@Control+z"],
    "سلام\nABC",
  ],
);
export const groups = ["fa-en", "fa", "ar", "he", "mixed"];
if (
  cases.length !== 100 ||
  new Set(cases.map((c) => JSON.stringify(c[2]))).size !== 100
)
  throw Error("Expected 100 distinct input sequences");

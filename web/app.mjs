import {
  $,
  el,
  put,
  fmt,
  action,
  modes,
  param,
  save,
  open,
  historyBars,
  select,
} from "./ui.mjs";
import { hundred } from "./model.mjs";
open((rows) => {
  const years = [...new Set(rows.map((r) => r[0]))],
    names = [
      "Cash",
      "Credit",
      "Credit tap",
      "Credit tap · mobile",
      "Debit",
      "Debit tap",
      "Debit tap · mobile",
      "Mobile app",
      "Other",
    ];
  const colors = [
    "#caff59",
    "#82bfff",
    "#ffcf54",
    "#fa9cca",
    "#c3a8fd",
    "#70efdc",
    "#ffa272",
    "#f8fafa",
    "#a8b9d2",
  ];
  const symbols = ["$", "C", "C+", "CM", "D", "D+", "DM", "M", "…"];
  const find = (year, mode) => rows.find((r) => r[0] === year && r[1] === mode);
  let year = param("year", years, years.at(-1)),
    mode = param("mode", ["volume", "value"], "volume"),
    method = param("method", names, names[0]),
    round = year === years.at(-1) ? years[0] : years.at(-1),
    answered = false;
  const tiles = Array.from({ length: 100 }, () => el("i", null, $("grid")));
  const legend = names.map((name, i) => {
    const b = action($("legend"), null, () => {
      method = name;
      render();
    });
    const icon = el("i", symbols[i], b);
    icon.style.setProperty("--c", colors[i]);
    icon.setAttribute("aria-hidden", true);
    el("span", name, b);
    el("strong", "", b);
    return b;
  });
  select("year", years, year, (y) => {
    year = +y;
    render();
  });
  const percent = (n) => (n == null ? "—" : fmt(n, 1) + "%");
  function render() {
    const row = find(year, mode),
      index = names.indexOf(method),
      mix = row.slice(2, 11),
      grid = hundred(mix);
    $("year").value = year;
    modes(mode, (m) => {
      mode = m;
      render();
    });
    put("metric", method + " · " + year);
    put("share", percent(mix[index]));
    grid.forEach((j, i) => {
      const t = tiles[i];
      t.className =
        (j === index ? "" : "dim ") + (mode === "value" ? "round" : "");
      t.style.setProperty("--c", colors[j]);
      t.textContent = symbols[j];
    });
    put(
      "caption",
      (mix[index] == null
        ? "No separate figure for " + method + "."
        : (mode === "volume"
            ? "About " +
              grid.filter((n) => n === index).length +
              " of 100 purchases"
            : "About $" +
              grid.filter((n) => n === index).length +
              " of every $100") + " used this method.") +
        " The grid rounds to whole units.",
    );
    legend.forEach((b, i) => {
      b.setAttribute("aria-pressed", String(i === index));
      b.lastChild.textContent = percent(mix[i]);
    });
    put("walletTitle", "In the wallet · " + year);
    const wallet = $("wallet");
    wallet.replaceChildren();
    if (row[11] == null)
      wallet.textContent = "The wallet table has no entry for this year.";
    else {
      el("b", "$" + fmt(row[12]), wallet);
      wallet.append(" cash on hand on average");
      el(
        "p",
        row[11] +
          "% held cash. " +
          row[13] +
          "% withdrew cash at a bank machine in the past week.",
        wallet,
      );
      el(
        "p",
        "$" +
          fmt(row[14]) +
          " per withdrawal · " +
          fmt(row[15], 1) +
          " withdrawals a month on average",
        wallet,
        "small",
      );
    }
    const shares = years.map((y) => find(y, mode)[index + 2]);
    put(
      "trend",
      method + " · share of " + (mode === "volume" ? "checkouts" : "dollars"),
    );
    historyBars(
      years,
      shares,
      year,
      (y) => {
        year = y;
        render();
      },
      "share",
      percent,
    );
    const first = shares.findIndex((v) => v != null);
    put(
      "change",
      first === shares.length - 1
        ? "First reported separately in " + yearLabel(first) + "."
        : yearLabel(first) +
            " · " +
            percent(shares[first]) +
            " → " +
            years.at(-1) +
            " · " +
            percent(shares.at(-1)),
    );
    save({ year, mode, method });
  }
  function yearLabel(n) {
    return years[n];
  }
  function ask() {
    put("question", "How many of 100 checkouts used cash in " + round + "?");
    put("answer", "");
    put("play", "Check my guess");
    answered = false;
  }
  $("play").onclick = () => {
    if (answered) {
      round = years[(years.indexOf(round) + 1) % years.length];
      ask();
      $("guess").select();
      return;
    }
    const n = $("guess").valueAsNumber;
    if (!Number.isFinite(n) || n < 0 || n > 100) {
      put("answer", "Enter a number from 0 to 100.");
      return;
    }
    year = round;
    mode = "volume";
    method = "Cash";
    const correct = find(year, mode)[2];
    put(
      "answer",
      "You guessed " +
        n +
        ". The diary share was " +
        percent(correct) +
        ". " +
        (Math.round(correct) === n
          ? "Right to the nearest checkout!"
          : "Difference of " +
            fmt(Math.abs(n - correct), 1) +
            " percentage points."),
    );
    answered = true;
    put("play", "Another year");
    render();
  };
  $("guess").oninput = () => {
    if (answered) ask();
  };
  ask();
  render();
});

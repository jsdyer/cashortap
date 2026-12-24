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
import { comparison, diary, guessGame, proof } from "./panels.mjs";
open((data) => {
  const {rows} = data;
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
    view = param("view",["quiz","compare","diary"],"quiz"),
    from = param("from",years,years[0]);
  const compare = comparison(data,years,names,patch=>{
    if (patch.method) method=patch.method;
    if (patch.from) from=patch.from;
    if (patch.year) year=patch.year;
    render();
  });
  const myCheckouts = diary(data,years,find,y=>{ year=y; render(); });
  guessGame(data,years,year,find,y=>{ year=y; method="Cash"; mode="volume"; render(); });
  function choose(id) {
    view=id;
    render();
  }
  document.querySelectorAll("[data-view]").forEach(b=>{
    b.onclick=()=>choose(b.dataset.view);
  });
  $("goCompare").onclick=()=>{
    choose("compare");
    $("compare").scrollIntoView({block:"start"});
    $("against").focus({preventScroll:true});
  };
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
    if (from===year) from=year===years[0]?years.at(-1):years[0];
    $("year").value = year;
    document.querySelectorAll("[data-view]").forEach(b=>{
      const active=b.dataset.view===view;
      b.setAttribute("aria-pressed",String(active));
      $(b.getAttribute("aria-controls")).hidden=!active;
    });
    if(view==="compare") compare({from,year,method});
    if(view==="diary") myCheckouts(year);
    put("copied","");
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
    put("reading",year+" · "+(mix[index]==null?"No separate figure":percent(mix[index])));
    proof($("gridProof"),[year],data.fields[index+2],mode);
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
    save({year,mode,method,...(view==="quiz"?{}:{view}),...(view==="compare"?{from}:{})});
  }
  function yearLabel(n) {
    return years[n];
  }
  render();
});

"""Reproduce this edition from verified sources. Only network checks use --fetch."""

import argparse, csv, hashlib, io, json, re, urllib.request, zipfile
from decimal import Decimal
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CONFIG = json.loads((ROOT / "scripts/edition.json").read_text())
ARCHIVE = ROOT / "archive" / CONFIG["checked"]


def rows(blob):
    return list(csv.reader(io.StringIO(blob.decode("utf-8-sig"))))


def ensure(condition):
    if not condition:
        raise ValueError(
            "Unexpected source coverage, field or control total. Review before publication."
        )


def authenticate(blob, source):
    if hashlib.sha256(blob).hexdigest() != source["sha256"]:
        raise ValueError("Changed source " + source["file"] + " requires a new edition")
    return blob


def wallet_table(page):
    """Isolate the survey table, ignoring changing headers and related news."""
    marker = b">Cash on hand and ABM withdrawals</caption>"
    ensure(page.count(marker) == 1)
    body, closing, _ = page.partition(marker)[2].partition(b"</table>")
    ensure(closing and b"<table" not in body)
    table = (b"<table><caption" + marker + body + closing).replace(b"\r\n", b"\n")
    return authenticate(
        table, {"sha256": CONFIG["table_sha256"], "file": "wallet-table.html"}
    )


def read_inputs(fetch):
    parts = []
    for src in CONFIG["sources"]:
        wallet = src["file"].endswith(".html")
        if fetch:
            with urllib.request.urlopen(src["url"], timeout=75) as response:
                content = response.read()
        else:
            content = (
                ARCHIVE / ("wallet-table.html" if wallet else src["file"])
            ).read_bytes()
        parts.append(wallet_table(content) if wallet else authenticate(content, src))
    return parts


def transform(parts):
    codes = "CASH CREDIT CTCC CTCCM DEBIT CTDC CTDCM MOBILE OTHER".split()

    def series(blob, metric):
        table = rows(blob)
        header, *values = table[table.index(["OBSERVATIONS"]) + 1 :]
        ensure(header == ["date", *["MOP_PAYMENT_" + metric + "_" + c for c in codes]])
        d = {}
        for date, *r in values:
            y = int(date[:4])
            ensure(y not in d and len(r) == len(codes))
            d[y] = [float(v) if v else None for v in r]
            ensure(abs(sum(n or 0 for n in d[y]) - 100) < 0.5)
        return d

    volume = series(parts[0], "VOLUME")
    value = series(parts[1], "VALUE")
    ensure(len(volume) == 9 and volume.keys() == value.keys())
    section = (
        parts[2]
        .decode()
        .split(">Cash on hand and ABM withdrawals</caption>")[1]
        .split("</table>")[0]
    )
    wallet = {}
    for row in re.findall(r"<tr[^>]*>(.*?)</tr>", section, re.S):
        cells = re.findall(r"<t[dh]>([\d.]+)</t[dh]>", row)
        if cells:
            ensure(len(cells) == 6 and int(cells[0]) not in wallet)
            wallet[int(cells[0])] = list(map(float, cells[1:]))
    ensure(wallet.keys() == volume.keys() - {2020} and wallet[2025][1] == 141)
    return [
        [
            "year",
            "measure",
            *codes,
            "holding_cash_pct",
            "average_cash_CAD",
            "weekly_ABM_pct",
            "average_ABM_CAD",
            "monthly_ABM_count",
        ],
        *[
            [y, mode, *series[y], *wallet.get(y, [None] * 5)]
            for y in sorted(volume)
            for mode, series in [("volume", volume), ("value", value)]
        ],
    ]


def generate(parts):
    data = transform(parts)
    ensure(len(data) > 1 and all(len(r) == len(data[0]) for r in data))
    dest = io.StringIO()
    csv.writer(dest, lineterminator="\n").writerows(data)
    series = {
        "fields": data[0],
        "rows": data[1:],
        "checked": CONFIG["checked"],
        "presets": CONFIG["presets"],
        "sample": CONFIG["sample"],
        "tolerance": CONFIG["tolerance"],
    }
    return {
        "series.json": json.dumps(series, ensure_ascii=False, separators=(",", ":"))
        + "\n",
        "series.csv": dest.getvalue(),
    }


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--check", action="store_true")
    cli.add_argument("--fetch", action="store_true")
    args = cli.parse_args()
    exports = generate(read_inputs(args.fetch))
    for name, body in exports.items():
        path = ROOT / "web" / name
        if args.check:
            ensure(path.read_text() == body)
        else:
            temp = path.with_suffix(".tmp")
            temp.write_text(body)
            temp.replace(path)
    print(
        "Verified",
        CONFIG["period"],
        len(json.loads(exports["series.json"])["rows"]),
        "records",
    )


if __name__ == "__main__":
    main()

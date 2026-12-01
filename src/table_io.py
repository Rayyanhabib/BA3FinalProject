"""
Shared table reader for the modeling scripts.

The processed data is stored as CSV (see data/data_dictionary.md). Older checkouts and a few
generated files (for example fresh_recovered_final.parquet) are still parquet. `read_table`
accepts either name and reads whichever file exists, preferring CSV, so a script works with
both layouts.

Scripts in src/ import it directly, because Python puts the script's own folder on sys.path:
    from table_io import read_table
"""
import pathlib

import numpy as np
import pandas as pd

DATE_COLUMNS = ("date", "dt")


def resolve(path):
    """Return the existing file for `path`, trying .csv first and then .parquet."""
    stem = pathlib.Path(path).with_suffix("")
    for suffix in (".csv", ".parquet"):
        candidate = stem.with_suffix(suffix)
        if candidate.exists():
            return candidate
    raise FileNotFoundError(
        f"No data file found for '{stem}' (looked for .csv and .parquet). "
        "Large files are shared on Google Drive: see the Data section of the README."
    )


def read_table(path, columns=None):
    """Read a processed table from CSV or parquet. `columns` limits what is loaded."""
    file = resolve(path)
    if file.suffix == ".parquet":
        return pd.read_parquet(file, columns=list(columns) if columns else None)
    header = pd.read_csv(file, nrows=0).columns
    use = list(columns) if columns else None
    if use:
        missing = [c for c in use if c not in header]
        if missing:
            raise KeyError(f"{file.name} has no column(s) {missing}")
    dates = [c for c in DATE_COLUMNS if c in header and (use is None or c in use)]
    return pd.read_csv(file, usecols=use, parse_dates=dates, low_memory=False)


def parse_hourly(cells, dtype="float32", length=24):
    """Turn a column of array-as-text cells, such as '[0.  0.1 0. ...]', into an (n, length) array.

    FreshRetailNet's hourly columns are saved in CSV as the text of a numpy array, which may
    wrap over several lines. Whitespace of any kind separates the values.
    """
    n = len(cells)
    text = " ".join(str(c).strip().strip("[]") for c in cells)
    values = np.fromstring(text, sep=" ", dtype="float64")
    if values.size != n * length:
        raise ValueError(f"expected {n * length} hourly values for {n} rows, found {values.size}")
    return values.reshape(n, length).astype(dtype)

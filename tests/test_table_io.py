"""Tests for src/table_io.py: CSV is preferred, parquet is the fallback, hourly text arrays parse."""
import pathlib
import sys

import numpy as np
import pandas as pd
import pytest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / "src"))
from table_io import parse_hourly, read_table, resolve  # noqa: E402


@pytest.fixture
def frame():
    return pd.DataFrame({"date": ["2024-01-01", "2024-01-02"], "store": [1, 2], "usable": [True, False],
                         "sales": [1.5, 2.5]})


def test_reads_csv_and_parses_dates(tmp_path, frame):
    frame.to_csv(tmp_path / "t.csv", index=False)
    out = read_table(tmp_path / "t.csv")
    assert pd.api.types.is_datetime64_any_dtype(out["date"])
    assert out["usable"].dtype == bool
    assert out["sales"].tolist() == [1.5, 2.5]


def test_csv_request_falls_back_to_parquet(tmp_path, frame):
    frame.to_parquet(tmp_path / "t.parquet", index=False)
    out = read_table(tmp_path / "t.csv")                 # asked for CSV, only parquet exists
    assert out["store"].tolist() == [1, 2]


def test_parquet_request_prefers_csv(tmp_path, frame):
    frame.to_csv(tmp_path / "t.csv", index=False)
    frame.assign(sales=[9.0, 9.0]).to_parquet(tmp_path / "t.parquet", index=False)
    assert resolve(tmp_path / "t.parquet").suffix == ".csv"
    assert read_table(tmp_path / "t.parquet")["sales"].tolist() == [1.5, 2.5]


def test_columns_subset(tmp_path, frame):
    frame.to_csv(tmp_path / "t.csv", index=False)
    out = read_table(tmp_path / "t.csv", columns=["date", "store"])
    assert list(out.columns) == ["date", "store"]
    assert pd.api.types.is_datetime64_any_dtype(out["date"])


def test_unknown_column_names_the_column(tmp_path, frame):
    frame.to_csv(tmp_path / "t.csv", index=False)
    with pytest.raises(KeyError, match="nope"):
        read_table(tmp_path / "t.csv", columns=["date", "nope"])


def test_missing_file_points_to_readme(tmp_path):
    with pytest.raises(FileNotFoundError, match="README"):
        read_table(tmp_path / "absent.csv")


def test_parse_hourly_handles_wrapped_numpy_text():
    row = np.arange(24, dtype="float64") / 10
    cells = [np.array2string(row, max_line_width=40), "[" + " ".join(["0"] * 24) + "]"]
    out = parse_hourly(pd.Series(cells), "float32")
    assert out.shape == (2, 24) and out.dtype == np.float32
    assert np.allclose(out[0], row) and out[1].sum() == 0


def test_parse_hourly_rejects_wrong_length():
    with pytest.raises(ValueError, match="expected"):
        parse_hourly(pd.Series(["[1 2 3]"]))

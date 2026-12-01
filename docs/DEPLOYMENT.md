# SurplusIQ: run, retrain, test and deploy

## What is in this folder

| Path | What it is |
|---|---|
| `surplusiq/` | The forecasting package: features, model loader, recommendations, upload validation |
| `models/surplusiq_v1/` | The trained deployable model: nine quantile models, `meta.json`, `metrics.json` |
| `src/train_deployable_final.py` | Retrains the deployable model from `data/processed/` |
| `app/` | The Streamlit website. Entry point: `app/streamlit_app.py` |
| `app/data/` | Your `_final` benchmark results (the Model performance page reads them) and `evidence.json` |
| `tests/` | 27 automated tests |
| `.streamlit/config.toml` | Theme and the 5 MB upload limit |

Merge these folders into your repo root (next to `src/`, `results/`, `data/`). Do not delete anything of yours.

## 1. Run it on your laptop (Windows PowerShell, repo root, venv active)

```powershell
pip install -r app\requirements.txt
streamlit run app/streamlit_app.py
```

A browser tab opens at http://localhost:8501. Try the Forecast tool with the demo bakery, then the Backtest page.

## 2. Run the tests

```powershell
pip install pytest
python -m pytest tests -q
```

All 27 should pass. Run this again after retraining the model.

## 3. Retrain the model on all 50,000 series (recommended before Dec 3)

The model shipped here was trained on a 6,000-series sample. For your final version:

```powershell
python src/train_deployable_final.py --threads 8 --overwrite
```

It needs `data\processed\fresh_clean.csv` (download it from Google Drive; the link is in the README) and `fresh_recovered_final.parquet` (kept in the repo). A parquet copy of `fresh_clean` is read if no CSV exists. It saves each of the nine models as it
finishes and can be restarted without `--overwrite` to continue. When it ends it rewrites `models/surplusiq_v1/metrics.json`,
which the website shows. Then run the tests again.

## 4. Fill in your evidence

Edit `app/data/evidence.json` with your real interview and survey numbers (leave a field as `null` if you do not have it).
The Evidence page shows only what you enter and says "not collected yet" otherwise.

## 5. Put it on GitHub

```powershell
git add surplusiq app models src/train_deployable_final.py tests docs .streamlit
git commit -m "Add SurplusIQ website and deployable model"
git pull --no-rebase --no-edit
git push
```

The model files total about 19 MB, which is fine for GitHub. Do not commit anything from `data/raw`.

## 6. Deploy a public link (Streamlit Community Cloud, free)

1. Go to https://share.streamlit.io, sign in with GitHub, and choose **Create app**.
2. Repository: your repo. Branch: `main`. **Main file path: `app/streamlit_app.py`**.
3. Open **Advanced settings** and choose the same Python version you develop with (yours is 3.13). If 3.13 is not offered,
   or a package fails to install, choose 3.12 instead.
4. Deploy.

Streamlit looks for the dependency file in the folder of the entrypoint first (`app/requirements.txt`) and then in the repo
root, so it uses `app/requirements.txt`. Your root `requirements.txt` is a Windows `pip freeze` and would fail on Linux, so it
is ignored. Optionally rename it to `requirements-dev.txt` to avoid confusion.

If your repo is private, Streamlit must be given access to it when you connect GitHub.

## 7. For the demo on Dec 3

- Run it locally as the main demo. Keep the hosted link as a backup.
- Before presenting, open every page once so nothing loads for the first time in front of the class.
- Use the Backtest page on a **real** store file if you have one. Say clearly that the demo bakery is synthetic.

## Uploading a real shop's data

CSV columns: `date`, `item`, `units_sold` (required) and optionally `made`, `sold_out` (0/1), `discount` (1.0 = full price), `event` (0/1),
`price`. The Forecast page has a downloadable template. If you record what you made and when an item sold out, include
`made` and `sold_out`: the Backtest then compares the model with what the shop actually made.

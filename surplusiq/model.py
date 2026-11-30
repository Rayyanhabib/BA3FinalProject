"""Load the saved quantile models and turn their output into decisions."""
import json
import pathlib

import lightgbm as lgb
import numpy as np

from .features import ALPHAS, FEATURES


def alpha_file(alpha):
    return f"q{int(round(alpha * 100)):02d}.txt"


class SurplusModel:
    """Nine LightGBM quantile models (10% ... 90%) predicting demand / recent level."""

    def __init__(self, path):
        self.path = pathlib.Path(path)
        self.meta = json.loads((self.path / "meta.json").read_text())
        self.alphas = list(self.meta["alphas"])
        self.features = list(self.meta["features"])
        assert self.features == FEATURES, "model was trained with a different feature list"
        self.boosters = [lgb.Booster(model_file=str(self.path / alpha_file(a))) for a in self.alphas]

    def predict_ratio(self, X):
        """(n rows, n quantiles) of demand/base, non-crossing and >= 0."""
        cols = [b.predict(X[self.features]) for b in self.boosters]
        P = np.clip(np.column_stack(cols), 0, None)
        return np.sort(P, axis=1)


# ----------------------------------------------------------------------------- decisions
def _grid(q, alphas, n=40):
    """Approximate demand distribution from a row of quantiles: n equally likely values."""
    u = (np.arange(n) + 0.5) / n
    return np.interp(u, alphas, q)


def expected_leftover(make, q, alphas):
    """E[(make - demand)+] for each item. q has shape (items, quantiles). Approximate: the
    lower tail below the 10% quantile is held at that quantile, so leftovers are slightly
    understated when the make quantity is far above typical demand."""
    make = np.atleast_1d(make).astype(float)
    return np.array([np.clip(m - _grid(qi, alphas), 0, None).mean() for m, qi in zip(make, q)])


def sellout_probability(make, q, alphas):
    """Estimated P(demand > make). Only resolvable between the 10% and 90% quantiles, so the
    result is clipped to [0.10, 0.90]; callers should show '<10%' / '>90%' at the ends."""
    make = np.atleast_1d(make).astype(float)
    out = []
    for m, qi in zip(make, q):
        qi = np.asarray(qi) + np.arange(len(qi)) * 1e-9          # strictly increasing for interp
        out.append(1.0 - np.interp(m, qi, alphas))
    return np.clip(np.array(out), 1 - alphas[-1], 1 - alphas[0])


def at_service_level(q, alphas, service):
    """Interpolate each item's quantile curve at the chosen service level."""
    return np.array([np.interp(service, alphas, qi) for qi in q])

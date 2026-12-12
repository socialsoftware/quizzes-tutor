"""The command-line tools of the evaluation read and write the files they are given: only inside the folder
they are run from (or the one given), so that a wrong or copied path cannot reach anything else."""
import os
from pathlib import Path


def under(root: Path | str, given: Path | str) -> Path:
    """`given` (absolute, or relative to `root`) with links and `..` resolved, if it is inside `root`."""
    base = os.path.realpath(root)
    path = os.path.realpath(os.path.join(base, os.fspath(given)))
    if os.path.commonpath([base, path]) != base:
        raise ValueError(f"{given} is outside {base}: run the tool from the folder that has your files")
    return Path(path)

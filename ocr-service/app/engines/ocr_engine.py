from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from typing import List, Optional, Sequence
import numpy as np


@dataclass
class OcrRawLine:
    text: str
    confidence: Optional[float]
    polygon: List[List[float]] = field(default_factory=list)


@dataclass
class OcrEngineResult:
    lines: List[OcrRawLine] = field(default_factory=list)
    warnings: List[str] = field(default_factory=list)
    engine_name: str = "unknown"
    language: str = "en"


class OcrEngine(ABC):
    @abstractmethod
    def is_ready(self) -> bool:
        raise NotImplementedError

    @abstractmethod
    def initialize(self, language: str = "en") -> None:
        raise NotImplementedError

    @abstractmethod
    def recognize(self, image: np.ndarray, language: str = "en") -> OcrEngineResult:
        raise NotImplementedError

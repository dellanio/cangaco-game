"""O catalogo inteiro dos predios: cada arquivo de familia entra aqui, e so aqui."""
from predios import PREDIOS
import predios_da_terra  # noqa: F401
import predios_da_vila  # noqa: F401
import predios_de_oficio  # noqa: F401

__all__ = ['PREDIOS']

from importlib import import_module
import pkgutil

def _import_all_models() -> None:
    package_name = __name__
    for module_info in pkgutil.walk_packages(__path__, prefix=f"{package_name}."):
        if module_info.ispkg:
            continue
        import_module(module_info.name)

_import_all_models()

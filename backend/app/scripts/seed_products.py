from __future__ import annotations

from contextlib import contextmanager
from typing import Iterable

from sqlalchemy import text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.db.session import SessionLocal
from app.models.products import Product

DEFAULT_PRODUCTS: list[str] = [
    "Tijolo 6 furos",
    "Cimento CP-II 50kg",
    "Areia Média (m³)",
    "Brita 1 (m³)",
    "Cal Hidratada 20kg",
    "Vergalhão 10mm",
    "Tubo PVC 100mm",
    "Telha Cerâmica",
    "Parafuso 3/16",
    "Porta de Madeira 80cm"
]

EXPLICIT_ID_PRODUCTS: dict[int, str] = {
    # 1: "Tijolo 6 furos",
    # 2: "Cimento CP-II 50kg",
    # 10: "Areia Média (m³)",
}


@contextmanager
def session_scope():
    """Prove uma sessão com commit/rollback automático."""
    db: Session = SessionLocal()
    try:
        yield db
        db.commit()
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()

def upsert_by_name(db: Session, names: Iterable[str]) -> list[Product]:
    """Insere produtos se não existirem (por nome). Retorna a lista final."""
    created: list[Product] = []
    for name in names:
        existing = db.query(Product).filter(Product.name == name).first()
        if existing:
            created.append(existing)
            continue
        p = Product(name=name)
        db.add(p)
        try:
            db.flush()
        except IntegrityError:
            db.rollback()
            existing = db.query(Product).filter(Product.name == name).first()
            if existing:
                created.append(existing)
                continue
            raise
        created.append(p)
    return created

def insert_with_explicit_ids(db: Session, id_to_name: dict[int, str]) -> None:
    if not id_to_name:
        return

    for pid, name in id_to_name.items():
        exists = db.query(Product).filter(
            (Product.id == pid) | (Product.name == name)
        ).first()
        if exists:
            continue

        db.execute(
            text("INSERT INTO products (id, name) VALUES (:id, :name)"),
            {"id": pid, "name": name},
        )

    db.flush()

def main() -> None:
    with session_scope() as db:
        if EXPLICIT_ID_PRODUCTS:
            insert_with_explicit_ids(db, EXPLICIT_ID_PRODUCTS)

        inserted = upsert_by_name(db, DEFAULT_PRODUCTS)

        rows = db.execute(text("SELECT id, name FROM products ORDER BY id")).fetchall()

        print("\nProdutos na tabela:")
        for r in rows:
            print(f"- {r.id}: {r.name}")

        print("\nInserção/atualização concluída!")
        if inserted:
            print("Últimos processados:")
            for p in inserted:
                print(f"  -> id={p.id} name={p.name}")


if __name__ == "__main__":
    main()

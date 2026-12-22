
from getpass import getpass

from app.database import SessionLocal
from app.models import User
from app.security import hash_password


def create_admin():
    db = SessionLocal()

    try:
        email = "admin@example.com"

        existing = db.query(User).filter(
            User.email == email
        ).first()

        if existing:
            print("Account already exists.")
            print("Current role:", existing.role)
            return

        password = input("Enter admin password: ")

        if not 12 <= len(password.encode("utf-8")) <= 72:
            print("Password must be 12-72 bytes.")
            return

        confirm = input("Confirm admin password: ")

        if password != confirm:
            print("Passwords do not match.")
            return

        admin = User(
            name="AquaRestore Administrator",
            email=email,
            password_hash=hash_password(password),
            role="admin",
            is_active=True
        )

        db.add(admin)
        db.commit()

        print("Administrator created successfully!")
        print("Email:", email)
        print("Role: admin")

    except Exception as e:
        db.rollback()
        print("Error:", e)

    finally:
        db.close()


if __name__ == "__main__":
    create_admin()

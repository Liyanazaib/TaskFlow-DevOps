
from app.auth import hash_password, verify_password

password = "MyPassword123"

# Generate password hash
hashed = hash_password(password)

print("Original password:", password)
print("Hashed password:", hashed)

# Verify correct password
print("Correct password:", verify_password(password, hashed))

# Verify incorrect password
print("Wrong password:", verify_password("WrongPassword", hashed))

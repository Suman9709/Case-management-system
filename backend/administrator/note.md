


# CRUD in firm
# Firm Name
# Firm logo
# Firm access
# get the notification of the case
# manage calender
# Get the hearing of the case according to per day a day before


- Create firm model
- ModelViewSet to make crud operations
- create firm with the username and password
- manage profile of the firm
- use serailaizers
- 


# POST /users/login/ — any active user can log in with username and `password. The response includes a token, role, superuser status, and firm summary.
# POST /users/logout/ — revokes the user’s token.
# GET /users/team/ — firm admins can list their firm’s users.
# POST /users/team/ — firm admins can create LAWYER and STAFF accounts. Passwords are write-only and validated.
# /administrator/account/firms/ — superusers can list and manage firms.
# /case/registernewcase/ — superusers see cases across firms; firm admins and staff see cases in their own firm.
# /case/registernewcase/today/ — cases with a hearing scheduled for today.
# /case/registernewcase/summary/ — total, open, in-progress, closed, and today’s hearing counts.

# vishwajeet@gmail.com
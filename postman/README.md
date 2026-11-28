# PulseFit API testing with Postman

This folder contains an importable Postman collection and a local environment for the endpoints currently implemented by the project.

## 1. Make sure the backend is running

If you have already started the backend, continue to step 2; do not start a second copy. Otherwise, open a terminal in the project root (the folder containing `package.json`) and run:

```powershell
npm run dev
```

Wait for the services to start. The local services use:

| Service | URL |
| --- | --- |
| Eureka | `http://localhost:8761` |
| API gateway | `http://localhost:8080` |
| Authentication | `http://localhost:8081` |
| Members | `http://localhost:8082` |
| Subscriptions | `http://localhost:8083` |
| Attendance | `http://localhost:8084` |

The Postman requests target the individual service URLs, matching the current frontend code.

## 2. Import into Postman

1. Open Postman and choose **Import**.
2. Import `PulseFit.postman_collection.json`.
3. Import `PulseFit-Local.postman_environment.json`.
4. Select **PulseFit Local** in the environment selector.

## 3. Demo request order

1. **Authentication → Login**: use the demo account already configured in the auth service (`admin` / `admin123`). A successful response returns a JWT and the collection saves it as `authToken`.
2. **Members → Create member**: creates a sample member and saves its returned ID as `memberId`.
3. **Members → Get member by ID**: confirms the saved ID is usable.
4. **Subscriptions → Create subscription**: associates a monthly subscription with `memberId` and saves the returned ID as `subscriptionId`. Change `expiryDate` if needed for your demo.
5. **Subscriptions → Check subscription status**: displays `ACTIVE` or `EXPIRED`.
6. **Attendance → Check in member**: records a check-in for the created member.
7. **Attendance → List attendance for member** and **Members → List members**: show the saved data.
8. Optionally try **Update member**, **Renew subscription**, then **Delete member** last.

The member and subscription IDs are saved automatically from successful create responses. If a later request reports that an ID is missing, run the corresponding create request again.

## What the token currently does

The login request demonstrates the auth endpoint and stores the returned token for inspection. The current member, subscription, and attendance controllers do not require or validate this token, and the collection intentionally does not attach it as authorization. Adding JWT authorization to those services is a separate backend feature.

## Connecting this to the frontend

The frontend is in `frontend/`. Open `index.html` through a local static server (for example, VS Code Live Server) to sign in, then use the separate `dashboard.html`, `members.html`, `subscriptions.html`, and `attendance.html` pages. The dashboard reads the member, subscription, and attendance services; the attendance page charts daily check-ins from the attendance records. Postman tests the APIs independently and does not populate or control the page.

The UI and backend must both be running for live responses. The login page calls the authentication service at port 8081; the other pages call the member, subscription, and attendance services at ports 8082–8084. The auth service allows login requests from local `localhost` and `127.0.0.1` frontend origins. Restart the auth service after backend changes so the updated CORS settings take effect. Browser CORS rules may prevent calls from the page even when the same request succeeds in Postman; Postman does not enforce browser CORS.

Only the demo login endpoint is currently implemented; there is no account-registration endpoint, so self-service sign-up is not available. The UI stores a successful login token for the current browser session, but the member, subscription, and attendance controllers do not validate or require JWTs yet. Frontend page navigation is not a substitute for backend authentication and authorization.

The databases are in-memory H2 databases, so their data is cleared when the corresponding service restarts.

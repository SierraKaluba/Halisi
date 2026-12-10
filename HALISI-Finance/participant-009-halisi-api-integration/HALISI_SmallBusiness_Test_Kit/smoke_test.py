"""HALISI Finance : test rapide des API (Python 3, sans dépendance)."""
import argparse
import base64
import json
from getpass import getpass
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import Request, build_opener, HTTPRedirectHandler

BASE_URL = "https://api.halisi.ai/v1"

# Sample financial data; keep API keys and accepted answers in English.
CREDIT = {
    "currency": "USD",
    "loan_amount": 100,
    "annual_income": 1000,
    "answers": {
        "q001": "less than 12 months",
        "q002": "Owner",
        "q003": "Always repaid on time",
        "q004": "No existing debt",
        "q005": "Stable throughout the year",
        "q006": "More than 6 months of expenses",
        "q007": "Multiple independent income sources",
        "q008": "Increasing",
        "q009": "Consistently positive",
        "q010": "Diversified customer base"
    }
}


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None  # Never forward the subscription key to another address.


def encode_image(path):
    raw = Path(path).read_bytes()
    image = base64.b64encode(raw).decode("ascii")
    if not raw.startswith(b"\xff\xd8") or len(image) > 8_000_000:
        raise ValueError("Image JPEG requise, maximum 8 000 000 caractères Base64.")
    return image


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--credit-only", action="store_true")
    parser.add_argument("--enroll-image")
    parser.add_argument("--same-person-image")
    parser.add_argument("--different-person-image")
    args = parser.parse_args()
    if not args.credit_only and not all((args.enroll_image, args.same_person_image, args.different_person_image)):
        parser.error("Indiquez les trois images JPEG ou utilisez --credit-only.")
    try:
        images = [] if args.credit_only else [encode_image(p) for p in (args.enroll_image, args.same_person_image, args.different_person_image)]
        credit = CREDIT
    except (OSError, ValueError) as exc:
        parser.error(str(exc))
    # Read the subscription key without displaying or storing it.
    key = getpass("Clé d’abonnement API : ").strip()
    if not key:
        parser.error("La clé est obligatoire.")
    opener = build_opener(NoRedirect())
    headers = {"Content-Type": "application/json", "Ocp-Apim-Subscription-Key": key}

    # Send a JSON request and decode the API response.
    def call(endpoint, payload):
        request = Request(f"{BASE_URL}/{endpoint}", json.dumps(payload).encode("utf-8"), headers, method="POST")
        try:
            with opener.open(request, timeout=180) as response:
                status, raw = response.status, response.read()
        except HTTPError as exc:
            status, raw = exc.code, exc.read()
        except (URLError, OSError):
            print("Erreur de connexion ou délai dépassé.")
            return 0, {}
        try:
            result = json.loads(raw)
            if not isinstance(result, dict):
                result = {}
        except (ValueError, UnicodeError):
            result = {}
        return status, result

    checks = []

    def report(name, ok, status, result):
        checks.append(ok)
        # Display only safe diagnostic fields, never biometric references or keys.
        info = {k: result[k] for k in ("status", "match", "score", "riskLevel", "final_interest_rate", "error", "field", "request_id") if k in result}
        print(f"{'OK' if ok else 'ÉCHEC'} | {name} | HTTP {status} | {json.dumps(info, ensure_ascii=False)}")

    # Tests 1 to 3: enroll, then verify the same and a different person.
    if not args.credit_only:
        status, result = call("biometric-enrollment", {"image": images[0]})
        enrolled = status == 200 and result.get("status") == "enrolled" and bool(result.get("identifier")) and bool(result.get("signature"))
        report("Inscription", enrolled, status, result)
        if enrolled:
            reference = {k: result[k] for k in ("identifier", "signature")}
            for label, image, expected in (("Même personne", images[1], True), ("Autre personne", images[2], False)):
                status, result = call("biometric-verification", dict(reference, image=image))
                report(label, status == 200 and result.get("match") is expected, status, result)
        else:
            print("NON EXÉCUTÉ | Vérification de la même personne")
            print("NON EXÉCUTÉ | Vérification d’une autre personne")
    # Test 4: assess a fictional low-risk small business application.
    status, result = call("credit-risk-assessment", credit)
    report("Risque de crédit", status == 200 and result.get("riskLevel") == "low" and result.get("final_interest_rate") == "16%", status, result)
    expected_count = 1 if args.credit_only else 4
    print(f"\n{sum(checks)}/{expected_count} tests réussis.")
    return 0 if sum(checks) == expected_count else 1


if __name__ == "__main__":
    raise SystemExit(main())

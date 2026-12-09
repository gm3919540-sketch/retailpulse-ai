from pathlib import Path
p=Path('backend/app/main.py');s=p.read_text(encoding='utf-8'); marker='app.add_exception_handler(RequestValidationError, safe_validation_error)'
if marker not in s:
 s+='\nfrom fastapi.exceptions import RequestValidationError\nfrom app.core.validation_errors import safe_validation_error\n'+marker+'\n';p.write_text(s,encoding='utf-8')
p=Path('backend/app/routers/jobs.py');s=p.read_text(encoding='utf-8');old="if when.tzinfo is None or when>now+timedelta(days=30):";new="if when.tzinfo is None or (data.run_at is not None and when <= now) or when>now+timedelta(days=30):"
if new not in s:
 if old not in s: raise SystemExit('Jobs source differs; inspect before patching')
 p.write_text(s.replace(old,new).replace('Use timezone-aware date within 30 days','Choose a future timezone-aware date within 30 days, or leave blank'),encoding='utf-8')

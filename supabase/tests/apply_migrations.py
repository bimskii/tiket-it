import pgserver, sys, pathlib
srv = pgserver.get_server("/tmp/pgtest/data", cleanup_mode=None)
def sql(q, user=None, expect_error=False):
    pre = ""
    if user: pre = f"set role authenticated; select set_config('request.jwt.claim.sub','{user}',false);"
    full = pre + q + (";reset role;" if user else "")
    try:
        r = srv.psql(full)
        return r
    except Exception as e:
        return "ERROR: " + str(e).strip().splitlines()[-1][:200]
for f in ["stub.sql", "/home/claude/tiket-it/supabase/migrations/0001_init.sql", "/home/claude/tiket-it/supabase/migrations/0002_storage.sql", "/home/claude/tiket-it/supabase/migrations/0003_unread.sql", "/home/claude/tiket-it/supabase/migrations/0004_requests.sql", "/home/claude/tiket-it/supabase/migrations/0005_request_notes.sql", "/home/claude/tiket-it/supabase/migrations/0006_request_workflow_enum.sql", "/home/claude/tiket-it/supabase/migrations/0007_request_workflow_profiles.sql", "/home/claude/tiket-it/supabase/migrations/0008_handovers.sql", "/home/claude/tiket-it/supabase/migrations/0009_handover_notes.sql"]:
    out = sql(pathlib.Path(f).read_text())
    print(f.split('/')[-1], "->", "OK" if "ERROR" not in str(out) else out)

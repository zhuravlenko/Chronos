**The Docker Desktop process must be running; otherwise, the commands will not work.**

To get started:
``docker compose up --watch --no-attach mongo-db``
    - `up` brings containers into an operational state
    - `--build` rebuilds the project
    - `--watch` monitors changes in the `/src` folders and rebuilds + restarts the project whenever changes occur
    - `--no-attach mongo-db` hides database logs for the current session to prevent them from flooding the output with messages

To finish the work:
2. ``docker compose down`` - lowers the container
You can add the `-v` flag here, which deletes all data in the volumes—this is where information that needs to persist between runs (such as avatars and database data) is stored.


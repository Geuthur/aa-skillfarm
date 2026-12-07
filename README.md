<div align="center">

# 📚 AA Skillfarm

**Skill queue and extraction tracker for [Alliance Auth](https://gitlab.com/allianceauth/allianceauth).**
See which skillfarm characters are training, which skills are ready to extract and what the farm earns.

[![Release](https://img.shields.io/pypi/v/aa-skillfarm?label=release)](https://pypi.org/project/aa-skillfarm/)
[![Python](https://img.shields.io/pypi/pyversions/aa-skillfarm)](https://pypi.org/project/aa-skillfarm/)
[![Django](https://img.shields.io/pypi/frameworkversions/django/aa-skillfarm.svg?label=django)](https://pypi.org/project/aa-skillfarm/)
[![License](https://img.shields.io/github/license/geuthur/aa-skillfarm)](LICENSE)
[![React](https://img.shields.io/badge/React-19-61dafb.svg)](frontend/)
<br>
[![Checks](https://github.com/Geuthur/aa-skillfarm/actions/workflows/autotester.yml/badge.svg)](https://github.com/Geuthur/aa-skillfarm/actions/workflows/autotester.yml)
[![codecov](https://codecov.io/gh/Geuthur/aa-skillfarm/graph/badge.svg?token=oFZPpgIXz4)](https://codecov.io/gh/Geuthur/aa-skillfarm)
[![pre-commit.ci status](https://results.pre-commit.ci/badge/github/Geuthur/aa-skillfarm/master.svg)](https://results.pre-commit.ci/latest/github/Geuthur/aa-skillfarm/master)
[![Translation status](https://weblate.geuthur.de/widget/allianceauth/aa-skillfarm/svg-badge.svg)](https://weblate.geuthur.de/engage/allianceauth/)

[Features](#-features) · [Screenshots](#-screenshots) · [Installation](#-installation) · [Permissions](#-permissions) · [Settings](#%EF%B8%8F-settings) · [Updating](#-updating) · [Translations](#-translations)

![Dashboard](https://raw.githubusercontent.com/geuthur/aa-skillfarm/master/docs/images/dashboard.png)

</div>

______________________________________________________________________

## ✨ Features

|     | Area               | What you get                                                                                                                                                                   |
| :-: | :----------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 🧑‍🌾  | **My Characters**  | Table of your skillfarm characters with the current training skill and progress, ready extractions, total SP and last sync, plus a skill queue and a skill setup per character |
| 🧬  | **Skill setup**    | Choose which trained skills a character farms. Only these count as extractions (a farmed skill trained to level V)                                                             |
| 🔔  | **Notifications**  | Once a day, a message about finished extractions of characters with notifications switched on, sent to the owner's main character                                              |
| 🌐  | **Overview**       | All users with visible skillfarm characters and their training counts, one page per user                                                                                       |
| 🔍  | **Skill Search**   | Type at least three letters and see which characters have a matching skill, with trained level and SP                                                                          |
| 🧮  | **Calculator**     | Injector revenue, extractor and PLEX costs and net profit from market prices, with editable prices and amounts                                                                 |
| 🛠️  | **Administration** | Audits of all characters with inspection, statistics, corporations with their unregistered characters, and update tasks                                                        |

**Everywhere**

- 🔎 Filter by training state (active, paused), extraction state (pending, reviewed) and search by character or corporation
- ✅ Mark ready extractions or a paused queue as reviewed, for one character or for all at once
- ⚠️ Hint when characters have no active training queue
- 🔄 Update status for every section, manual update per character from the settings page
- 🔕 Notifications per character, and a per-user setting to disable all of them
- 📋 Copy button next to the character name to search the pilot in game
- 🔗 Characters can also be added through CharLink if it is installed
- 🌍 Translated into several languages via Weblate

## 📸 Screenshots

<table>
  <tr>
    <td align="center"><img src="https://raw.githubusercontent.com/geuthur/aa-skillfarm/master/docs/images/skillqueue.png" alt="Character Skillqueue" width="400"><br><b>Character skill queue</b></td>
    <td align="center"><img src="https://raw.githubusercontent.com/geuthur/aa-skillfarm/master/docs/images/skillsetup.png" alt="Character Skillsetup" width="400"><br><b>Skill setup</b></td>
  </tr>
  <tr>
    <td align="center" colspan="2"><img src="https://raw.githubusercontent.com/geuthur/aa-skillfarm/master/docs/images/calculator.png" alt="Skill Calculator" width="400"><br><b>Calculator</b></td>
  </tr>
</table>

## 📦 Installation

> [!IMPORTANT]
> **Requirements:** Alliance Auth **5.2** or newer, Python 3.12 to 3.14.
> AA Skillfarm uses [django-eveonline-sde](https://pypi.org/project/django-eveonline-sde/) for EVE static data and [django-ninja](https://pypi.org/project/django-ninja/) for its API; both are installed automatically.

### 1. Install the package

Activate the virtual environment of your Alliance Auth, then:

```shell
pip install aa-skillfarm
```

### 2. Add the apps to `local.py`

```python
INSTALLED_APPS += [
    "eve_sde",  # skip if already installed
    "skillfarm",
]

# Required by eve_sde, skip if already present
INSTALLED_APPS = ["modeltranslation"] + INSTALLED_APPS
```

### 3. Add the scheduled tasks to `local.py`

```python
if "skillfarm" in INSTALLED_APPS:
    CELERYBEAT_SCHEDULE["AA Skillfarm :: Update All Skillfarm"] = {
        "task": "skillfarm.tasks.update_all_skillfarm",
        "schedule": 1800,  # every 30 minutes
    }
    CELERYBEAT_SCHEDULE["AA Skillfarm :: Check Skillfarm Notification"] = {
        "task": "skillfarm.tasks.check_skillfarm_notifications",
        "schedule": crontab(minute=0, hour="*/24"),  # daily at 00:00 UTC
    }
    CELERYBEAT_SCHEDULE["AA Skillfarm :: Update All Prices"] = {
        "task": "skillfarm.tasks.update_all_prices",
        "schedule": crontab(minute=0, hour="0"),  # daily at 00:00 UTC
    }

# Skip if you already have it
if "eve_sde" in INSTALLED_APPS:
    CELERYBEAT_SCHEDULE["EVE SDE :: Check for SDE Updates"] = {
        "task": "eve_sde.tasks.check_for_sde_updates",
        "schedule": crontab(minute="0", hour="12"),  # daily 12:00 UTC
    }
```

### 4. Migrate, load the SDE and prices, and collect static files

```shell
python manage.py migrate
python manage.py esde_load_sde            # once, skip if already loaded
python manage.py skillfarm_load_prices    # preloads the prices for the calculator
python manage.py collectstatic --noinput
```

Run `skillfarm_load_prices` after `esde_load_sde`: it needs the SDE types of Skill Injector, Skill Extractor and PLEX.

### 5. Restart Alliance Auth

Restart your supervisor services (or containers) so the workers pick up the new tasks.

### 6. Give permissions and add characters

Give your members `skillfarm.basic_access` (see [Permissions](#-permissions)), then each user adds their characters with **Add Character** in the menu of the app. It asks for the ESI scopes `esi-skills.read_skills.v1` and `esi-skills.read_skillqueue.v1`.

<details>
<summary><b>Optional: own log file</b></summary>

Make sure Alliance Auth can write to the `log` folder.

```python
LOGGING["handlers"]["skillfarm_file"] = {
    "level": "INFO",
    "class": "logging.handlers.RotatingFileHandler",
    "filename": os.path.join(BASE_DIR, "log/skillfarm.log"),
    "formatter": "verbose",
    "maxBytes": 1024 * 1024 * 5,
    "backupCount": 5,
}
LOGGING["loggers"]["extensions.skillfarm"] = {
    "handlers": ["skillfarm_file"],
    "level": "DEBUG",
}
```

</details>

## 🔐 Permissions

> [!NOTE]
> Every page and every API call requires `basic_access`. The other permissions do not include it.

| Permission     | Who should get it | Grants                                                                                                                                                                                         |
| :------------- | :---------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `basic_access` | All members       | Use the app and manage their own characters                                                                                                                                                    |
| `corp_access`  | Corp leadership   | See all skillfarm characters of the own corporation (corporation of the main character) and the own corporation in the Administration. Read-only: managing stays limited to the own characters |
| `admin_access` | Admins            | See and manage all characters, use the Administration (audits, inspection, statistics, update of a single character)                                                                           |

Some actions are only for superusers, whatever permissions they have: force refresh, queueing the update of all characters or of the prices, and deleting a character from the Administration.

## ⚙️ Settings

All settings are optional and go into `local.py`.

| Setting                             | Default       | Description                                                                                          |
| :---------------------------------- | :------------ | :--------------------------------------------------------------------------------------------------- |
| `SKILLFARM_APP_NAME`                | `"Skillfarm"` | Name of the app in the menu                                                                          |
| `SKILLFARM_TASKS_TIME_LIMIT`        | `7200`        | Time in seconds after which a task times out                                                         |
| `SKILLFARM_BULK_METHODS_BATCH_SIZE` | `500`         | Database rows per batch when saving skills and skill queues. Lower it on `max_allowed_packet` errors |
| `SKILLFARM_PRICE_SOURCE_ID`         | `60003760`    | Station ID the base prices are fetched for (default: Jita 4-4)                                       |
| `SKILLFARM_LOGGER_USE`              | `False`       | Defined, but not read by the app yet                                                                 |
| `SKILLFARM_CHAR_MAX_INACTIVE_DAYS`  | `3`           | Defined, but not read by the app yet                                                                 |

The stale time of the sections (30 minutes for `skills` and `skillqueue`) is fixed in the app and cannot be changed with a setting.

## 🔄 Updating

```shell
pip install -U aa-skillfarm
python manage.py migrate
python manage.py collectstatic --noinput
```

Then restart Alliance Auth. Check the [CHANGELOG](CHANGELOG.md) for breaking changes first.

## 🌍 Translations

[![Translations](https://weblate.geuthur.de/widget/allianceauth/aa-skillfarm/multi-auto.svg)](https://weblate.geuthur.de/engage/allianceauth/)

Help translate AA Skillfarm into your language on [Weblate](https://weblate.geuthur.de/engage/allianceauth/).

## 🤝 Contributing

Bug reports and ideas are welcome in the [issues](https://github.com/Geuthur/aa-skillfarm/issues). Before a pull request, please read the [contribution guidelines](CONTRIBUTING.md).

If you like the app, you can support it here:

[![ko-fi](https://ko-fi.com/img/githubbutton_sm.svg)](https://ko-fi.com/W7W810Q5J4)

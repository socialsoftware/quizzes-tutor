<h1 align="center">Quizzes Tutor</h1>

<p align="center">
  <a href="https://github.com/socialsoftware/quizzes-tutor/actions">
    <img src="https://img.shields.io/github/actions/workflow/status/socialsoftware/quizzes-tutor/build.yml?branch=master" alt="Build">
  </a>
  <a href="https://quizzes-tutor.tecnico.ulisboa.pt/">
    <img src="https://img.shields.io/website?url=https%3A%2F%2Fquizzes-tutor.tecnico.ulisboa.pt" alt="Website">
  </a>
  <!-- Uncomment when sslbadge updates its ssl certificates lol -->
  <!--a href="https://www.ssllabs.com/ssltest/analyze.html?d=quizzes-tutor.tecnico.ulisboa.pt">
    <img src="https://sslbadge.org/?domain=quizzes-tutor.tecnico.ulisboa.pt" alt="SSL configuration">
  </a-->
  <a href="https://github.com/socialsoftware/quizzes-tutor/blob/master/LICENSE">
    <img src="https://img.shields.io/github/license/socialsoftware/quizzes-tutor"alt="License">
  </a>
</p>

<p align="center">
  <!-- Snyk badge takes too long to load -->
  <!-- a href="https://snyk.io/test/github/socialsoftware/quizzes-tutor?targetFile=backend/pom.xml">
    <img src="https://snyk.io/test/github/socialsoftware/quizzes-tutor/badge.svg?targetFile=backend/pom.xml" alt="Backend vulnerabilities">
  </a>
  <a href="https://snyk.io/test/github/socialsoftware/quizzes-tutor?targetFile=frontend/package.json">
    <img src="https://snyk.io/test/github/socialsoftware/quizzes-tutor/badge.svg?targetFile=frontend/package.json" alt="Frontend vulnerabilities">
  </a-->

  <a href="https://github.com/prettier/prettier">
    <img src="https://img.shields.io/badge/code_style-prettier-ff69b4.svg?" alt="code style: prettier">
  </a>
  <a href="https://codecov.io/gh/socialsoftware/quizzes-tutor/branch/master">
    <img src="https://codecov.io/gh/socialsoftware/quizzes-tutor/branch/master/graph/badge.svg" alt="Code Coverage">
  </a>
</p>

<p align="center">
  <a href="https://quizzes-tecnico.slack.com">
    <img src="https://upload.wikimedia.org/wikipedia/commons/d/d5/Slack_icon_2019.svg" width="40"> Slack Discussion Group
  </a>
</p>

<p align="center">
  <a href="https://quizzes-tutor.tecnico.ulisboa.pt/">
    <img src="https://github.com/socialsoftware/quizzes-tutor/blob/master/frontend/public/logo_optimized.png" width="40"> Quizzes Tutor Service
  </a>
</p>

<p align="left"><i><b>Vue.js</b> web application and <b>Spring-boot</b> API</i></p>
<p align="center"><i>with <b>multiple choice questions</b> for students</i></p>
<p align="right"><i>and <b>quiz management</b> for teachers</i></p>

<p align="center">
  <a href="#about">About</a> •
  <a href="#technologies">Technologies</a> •
  <a href="#installation">Installation</a> •
  <a href="#testing">Testing</a> •
  <a href="#patreons">Patreons</a> •
  <a href="#contributing">Contributing</a> •
  <a href="#license">License</a>
</p>

# About

<img align="right" src="./frontend/public/Screenshot.png" height="250">

<br/>

**Quizzes Tutor** allows teachers to create and reuse, multiple-choice questions with images and topics which can be inserted in assessments and quizzes. Its development started as an effort of project IMPRESS to share and reuse questions and quizzes of software engineering. 

<br/>
 
It is currently integrated with IST authentication such that it can be used for any course.

<br/>

Students can then answer those questions in sugested quizzes or generated quizzes (pseudo-random) providing them with a useful **self-assessment tool** to improve their learning.

 <br/>

# Technologies

* Require download
  * [Postgres 18](https://www.postgresql.org/)
  * [Java 25](https://openjdk.org/projects/jdk/25/)
  * [Node 24](https://nodejs.org/en/) ([Node Version Manager](https://github.com/nvm-sh/nvm) recommended)
  * [Python 3.14](https://www.python.org/) for the question generation and fraud services ([uv](https://docs.astral.sh/uv/) installs it if your system has an older one)
  * [Ollama](https://ollama.com/) (optional) to generate questions with a model running on your machine
  * [Docker](https://www.docker.com/)
* No download required
  * [Maven](https://maven.apache.org/) (`backend/mvnw` fetches the pinned version)
  * [Spring-boot](https://spring.io/)
  * [Vue.js](https://vuejs.org/)

# Installation

* **Install**
```
sudo apt update && sudo apt upgrade
sudo apt install openjdk-25-jdk postgresql
```
* **Start db, change to postgres user and create DB**
```
sudo service postgresql start
sudo su -l postgres
dropdb tutordb
createdb tutordb
```
* **Create user to access db**
```
psql tutordb
CREATE USER your-username WITH SUPERUSER LOGIN PASSWORD 'yourpassword';
\q
exit
```
* **Go to [API Service Agreement](https://fenix.tecnico.ulisboa.pt/personal/external-applications/api-service-agreement) and then to [Applications](https://fenix.tecnico.ulisboa.pt/personal/external-applications/#/applications)  and create an application that redirects to http://localhost:8081/login and accessess curricular and information**
* **Rename `backend/src/main/resources/application-dev.properties.example` to `application-dev.properties` and fill its fields**
* **Run server**
```
cd backend
./mvnw clean spring-boot:run
```
* **See documentation on http://localhost:8080/swagger-ui.html**
* **Rename `frontend/example.env` to `.env` and fill its fields**
* **Run frontend**
```
cd frontend
npm install
npm run dev
```
* **Python services**: each has a `requirements.in` (what it needs) and a `requirements.txt`, the exact versions with hashes that its Docker image installs (`pip install --require-hashes --only-binary :all:`). To upgrade, compile again with `uv pip compile requirements.in --generate-hashes -o requirements.txt`.
* **Question generation service** (`aqg-service`, port 8000) — writes the generated questions and the reply drafts in discussions
```
cd aqg-service
python3.14 -m venv .venv            # or: uv venv --python 3.14 .venv
.venv/bin/pip install -r requirements.txt
cp example.env .env
```
  Fill `.env` for a run without Docker:
  * `DATABASE_URL=postgresql://your-username:yourpassword@localhost:5432/tutordb` (its tables go to a schema `aqg` of the same database)
  * `MATERIALS_DIR=./materials` (where the uploaded files are kept)
  * a model: `LLM_PROVIDER` and `LLM_MODEL`, and the key of that provider (`NVIDIA_NIM_API_KEY`, `OPENAI_API_KEY` or `ANTHROPIC_API_KEY`); for Ollama, `LLM_PROVIDER=ollama`, `OLLAMA_BASE_URL=http://localhost:11434` and a model you pulled (`ollama pull llama3.2:3b`)

  These are only the starting values: an administrator can change the model, the fallbacks and the Ollama address later in *Administration › Question Generation Model*. API keys are only ever read from `.env`.
```
cd aqg-service
set -a && . ./.env && set +a
.venv/bin/uvicorn app.main:app --port 8000
```
  The backend finds it through `aqg.service.url` in `application-dev.properties` (`http://localhost:8000`).
* **Fraud service** (`fraud-service`, port 5000, optional) — the fraud statistics of the teacher dashboard
```
cd fraud-service
python3.14 -m venv .venv            # or: uv venv --python 3.14 .venv
.venv/bin/pip install -r requirements.txt
cp example.env .env                 # the same database user, password, port and name as the backend
set -a && . ./.env && set +a
.venv/bin/python -m flask run --port 5000
```
* **Access http://localhost:8081**

# Testing

```
cd backend  && ./mvnw clean -Ptest test   # unit tests (Spock, H2 in memory)
cd frontend && npm run test:unit          # unit tests (vitest)
cd frontend && npm run test:e2e           # end-to-end (Cypress, needs both servers)
```

```
cd aqg-service && .venv/bin/pip install -r requirements-dev.txt && .venv/bin/python -m pytest
```

See [RUNNING-AND-TESTING.md](RUNNING-AND-TESTING.md) for the integration and load tests, for
running against a database dump, and for where the demo quizzes come from.

> The Cypress suite and the backend integration tests **delete data without a `WHERE` clause**.
> Point them at a disposable database only.

# Patreons

A special thanks to our patreons for supporting this project:

<table>
  <tr>
    <td width="30%">
      <a href="https://tecnico.ulisboa.pt/pt/" target="_blank">
        <img width="100%" src="https://math.tecnico.ulisboa.pt/img/Tecnico_logo.svg" alt="Técnico Logo"/>
      </a>
    </td>
    <td width="30%">
      <a href="https://impress-project.eu/" target="_blank">
        <img width="100%" src="https://www.inesc-id.pt/wp-content/uploads/2018/01/impress_logo_703x316.png" alt="IMPRESS Logo"/>
      </a>
    </td>
    <td width="30%">
      <a href="https://www.inesc-id.pt" target="_blank">
      <img width="100%" src="https://www.inesc-id.pt/wp-content/uploads/2019/06/INESC-ID-logo_01.png" alt="INESC Logo"/>
    </a>
  </td>
  </tr>
</table>

# Contributing

Your contributions are always welcome! Please have a look at the [contribution guidelines](https://github.com/socialsoftware/quizzes-tutor/wiki/Guidelines) first.

# License

This project is licensed under the MIT License - see the [LICENSE](https://github.com/socialsoftware/quizzes-tutor/blob/master/LICENSE) file for details.

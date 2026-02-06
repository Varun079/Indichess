# IndiChess

A microservice-based Chess application featuring real-time gameplay, matchmaking, and user management.

## Architecture

This project consists of the following microservices:

*   **api-gateway**: Entry point for authentication and routing.
*   **internal-communication-service**: Service Discovery (Eureka).
*   **config-service**: Centralized configuration management.
*   **user-service**: User authentication, profiles, and administration.
*   **match-service**: Game logic, matchmaking, and real-time WebSocket gameplay.

## Technology Stack

*   **Java 17**
*   **Spring Boot 3.2.2**
*   **Spring Cloud 2023.0.0**
*   **MySQL**: Relational database for Users and Matches.
*   **Redis**: Caching and WebSocket session management.
- **Docker & Kubernetes**: Containerization and orchestration.

## Docker Images
The following images are available on Docker Hub:
- [Frontend](https://hub.docker.com/r/varun079/indichess-frontend)
- [API Gateway](https://hub.docker.com/r/varun079/indichess-gateway)
- [Match Service](https://hub.docker.com/r/varun079/indichess-match)
- [User Service](https://hub.docker.com/r/varun079/indichess-user)
- [Auth Service](https://hub.docker.com/r/varun079/indichess-auth)
- [Eureka Service](https://hub.docker.com/r/varun079/indichess-eureka)

## Getting Started

1.  **Clone the repository**.
2.  **Start the Config Service**.
3.  **Start the Discovery Service** (`internal-communication-service`).
4.  **Start dependent services** (`user-service`, `match-service`).
5.  **Start the API Gateway**.

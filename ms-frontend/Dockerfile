# Build (Angular 22 requiere Node >= 22.12)
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
# URL publica del Gateway que usara el navegador (se fija al compilar)
ARG API_URL=http://localhost:8080
RUN sed -i "s#http://localhost:8080#${API_URL}#" src/environments/environment.ts \
 && npx ng build --configuration production

# Run
FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/ms-frontend/browser /usr/share/nginx/html
EXPOSE 80

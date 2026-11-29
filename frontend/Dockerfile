FROM nginx:alpine
COPY index.html style.css script.js /usr/share/nginx/html/
COPY images/ /usr/share/nginx/html/images/
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 CMD ["wget", "--quiet", "--tries=1", "--spider", "http://localhost:80/"]
CMD ["nginx", "-g", "daemon off;"]

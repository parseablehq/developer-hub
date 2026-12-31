// Published configuration excerpts used by the end-to-end installation guides.
// Keep changes compatible with the Parseable chart and Operator revisions in these examples.

export const enterpriseImage = "quay.io/parseablehq/parseable-enterprise:v3.2.10";
export const operatorRevision = "071690619f1afd7297313c1400312fa66423c340";

export const composeTemplate = `x-parseable: &parseable
  image: \${PARSEABLE_IMAGE:-quay.io/parseablehq/parseable-enterprise:v3.2.10}
  command: ["parseable-enterprise", "\${PARSEABLE_STORE:-s3-store}"]
  env_file: [./parseable.env]
  restart: unless-stopped
  healthcheck:
    test: ["CMD", "wget", "-q", "--spider", "http://127.0.0.1:8000/api/v1/liveness"]
    interval: 15s
    timeout: 5s
    retries: 8

services:
  parseable-prism:
    <<: *parseable
    ports: ["127.0.0.1:8000:8000"]
    environment:
      P_MODE: prism
      P_PRISM_ENDPOINT: parseable-prism:8000
      P_STAGING_DIR: /data/staging
    volumes:
      - ./data/prism/staging:/data/staging
      - ./credentials:/run/parseable-credentials:ro

  parseable-query:
    <<: *parseable
    ports: ["127.0.0.1:8010:8000"]
    environment:
      P_MODE: query
      P_QUERIER_ENDPOINT: parseable-query:8000
      P_STAGING_DIR: /data/staging
      P_HOT_TIER_DIR: /data/hot-tier
    volumes:
      - ./data/query/staging:/data/staging
      - ./data/query/hot-tier:/data/hot-tier
      - ./credentials:/run/parseable-credentials:ro
    depends_on:
      parseable-prism:
        condition: service_healthy

  parseable-ingest:
    <<: *parseable
    ports: ["127.0.0.1:8020:8000"]
    environment:
      P_MODE: ingest
      P_INGESTOR_ENDPOINT: parseable-ingest:8000
      P_STAGING_DIR: /data/staging
    volumes:
      - ./data/ingest/staging:/data/staging
      - ./credentials:/run/parseable-credentials:ro
    depends_on:
      parseable-prism:
        condition: service_healthy`;

export const operatorTemplate = `apiVersion: parseable.com/v1
kind: ParseableCluster
metadata:
  name: parseable
  namespace: parseable
spec:
  deploymentOrder: [prism, query, ingestor]
  nodes:
    - name: prism
      kind: statefulset
      type: prism
      replicas: 1
      k8sConfig: parseable-prism
      parseableConfig: enterprise
    - name: query
      kind: statefulset
      type: query
      replicas: 1
      k8sConfig: parseable-query
      parseableConfig: enterprise
    - name: ingestor
      kind: statefulset
      type: ingestor
      replicas: 1
      k8sConfig: parseable-ingestor
      parseableConfig: enterprise
  parseableConfig:
    - name: enterprise
      secretName: parseable-env-secret
      cliArgs: []
  k8sConfig:
    - name: parseable-prism
      labels: {}
      image: quay.io/parseablehq/parseable-enterprise:v3.2.10
      imagePullPolicy: IfNotPresent
      resources:
        requests: {cpu: "1", memory: 1Gi}
        limits: {cpu: "2", memory: 2Gi}
      env:
        - {name: P_MODE, value: "prism"}
        - {name: P_STAGING_DIR, value: /data/staging}
        - {name: P_PRISM_ENDPOINT, value: "parseable-prism:8000"}
        - {name: P_PROMQL_RESULTS_CACHE_DIR, value: /data/promql-cache}
        - name: P_CLUSTER_SECRET
          valueFrom:
            secretKeyRef: {name: parseable-env-secret, key: cluster.secret}
      readinessProbe:
        httpGet: {path: /api/v1/liveness, port: 8000}
        periodSeconds: 10
      service:
        - metadata: {name: parseable-prism-headless}
          spec:
            clusterIP: None
            publishNotReadyAddresses: true
            ports:
              - {name: http, port: 8000, targetPort: 8000}
        - metadata: {name: parseable-prism}
          spec:
            ports:
              - {name: http, port: 8000, targetPort: 8000}
      volumeMount:
        - {name: staging, mountPath: /data/staging}
        - {name: promql-cache, mountPath: /data/promql-cache}
      volumeClaimTemplate:
        - metadata: {name: staging}
          spec:
            accessModes: [ReadWriteOnce]
            storageClassName: replace-with-storage-class
            resources:
              requests: {storage: 5Gi}
        - metadata: {name: promql-cache}
          spec:
            accessModes: [ReadWriteOnce]
            storageClassName: replace-with-storage-class
            resources:
              requests: {storage: 5Gi}
      initContainers:
        - name: set-disk-owner
          image: busybox:1.37
          command: ["chown", "10001:10001", "/data/staging", "/data/promql-cache"]
          securityContext: {runAsUser: 0}
          volumeMounts:
            - {name: staging, mountPath: /data/staging}
            - {name: promql-cache, mountPath: /data/promql-cache}
    - name: parseable-query
      labels: {}
      image: quay.io/parseablehq/parseable-enterprise:v3.2.10
      imagePullPolicy: IfNotPresent
      resources:
        requests: {cpu: "1", memory: 1Gi}
        limits: {cpu: "2", memory: 2Gi}
      env:
        - {name: P_MODE, value: "query"}
        - {name: P_STAGING_DIR, value: /data/staging}
        - name: HOSTNAME
          valueFrom:
            fieldRef: {fieldPath: metadata.name}
        - {name: P_HOT_TIER_DIR, value: /data/hot-tier}
        - name: P_CLUSTER_SECRET
          valueFrom:
            secretKeyRef: {name: parseable-env-secret, key: cluster.secret}
      readinessProbe:
        httpGet: {path: /api/v1/liveness, port: 8000}
        periodSeconds: 10
      service:
        - metadata: {name: parseable-query-headless}
          spec:
            clusterIP: None
            publishNotReadyAddresses: true
            ports:
              - {name: http, port: 8000, targetPort: 8000}
        - metadata: {name: parseable-query}
          spec:
            ports:
              - {name: http, port: 8000, targetPort: 8000}
      volumeMount:
        - {name: staging, mountPath: /data/staging}
        - {name: hot-tier, mountPath: /data/hot-tier}
      volumeClaimTemplate:
        - metadata: {name: staging}
          spec:
            accessModes: [ReadWriteOnce]
            storageClassName: replace-with-storage-class
            resources:
              requests: {storage: 5Gi}
        - metadata: {name: hot-tier}
          spec:
            accessModes: [ReadWriteOnce]
            storageClassName: replace-with-storage-class
            resources:
              requests: {storage: 15Gi}
      initContainers:
        - name: set-disk-owner
          image: busybox:1.37
          command: ["chown", "10001:10001", "/data/staging", "/data/hot-tier"]
          securityContext: {runAsUser: 0}
          volumeMounts:
            - {name: staging, mountPath: /data/staging}
            - {name: hot-tier, mountPath: /data/hot-tier}
    - name: parseable-ingestor
      labels: {}
      image: quay.io/parseablehq/parseable-enterprise:v3.2.10
      imagePullPolicy: IfNotPresent
      resources:
        requests: {cpu: "1", memory: 1Gi}
        limits: {cpu: "2", memory: 2Gi}
      env:
        - {name: P_MODE, value: "ingest"}
        - {name: P_STAGING_DIR, value: /data/staging}
        - name: HOSTNAME
          valueFrom:
            fieldRef: {fieldPath: metadata.name}
        - name: P_CLUSTER_SECRET
          valueFrom:
            secretKeyRef: {name: parseable-env-secret, key: cluster.secret}
      readinessProbe:
        httpGet: {path: /api/v1/liveness, port: 8000}
        periodSeconds: 10
      service:
        - metadata: {name: parseable-ingestor-headless}
          spec:
            clusterIP: None
            publishNotReadyAddresses: true
            ports:
              - {name: http, port: 8000, targetPort: 8000}
        - metadata: {name: parseable-ingestor}
          spec:
            ports:
              - {name: http, port: 8000, targetPort: 8000}
      volumeMount:
        - {name: staging, mountPath: /data/staging}
      volumeClaimTemplate:
        - metadata: {name: staging}
          spec:
            accessModes: [ReadWriteOnce]
            storageClassName: replace-with-storage-class
            resources:
              requests: {storage: 5Gi}
      initContainers:
        - name: set-disk-owner
          image: busybox:1.37
          command: ["chown", "10001:10001", "/data/staging"]
          securityContext: {runAsUser: 0}
          volumeMounts:
            - {name: staging, mountPath: /data/staging}`;

export const operatorRbac = `kubectl create namespace parseable-operator
kubectl -n parseable-operator create serviceaccount parseable-operator

kubectl create clusterrole parseable-operator-reader \
  --verb=get,list,watch \
  --resource=parseableclusters.parseable.com,parseableclusterautoscalers.parseable.com,parseableclusterchaos.parseable.com,secrets,services,statefulsets.apps,deployments.apps,persistentvolumeclaims
kubectl create clusterrolebinding parseable-operator-reader \
  --clusterrole=parseable-operator-reader \
  --serviceaccount=parseable-operator:parseable-operator

kubectl -n parseable create role parseable-operator-writer \
  --verb=create,update,patch,delete --resource=statefulsets.apps,deployments.apps,services
kubectl -n parseable create role parseable-operator-reconciler \
  --verb=create,update,patch \
  --resource=events,parseableclusters.parseable.com,parseableclusters.parseable.com/status,parseableclusters.parseable.com/finalizers
kubectl -n parseable create rolebinding parseable-operator-writer \
  --role=parseable-operator-writer --serviceaccount=parseable-operator:parseable-operator
kubectl -n parseable create rolebinding parseable-operator-reconciler \
  --role=parseable-operator-reconciler --serviceaccount=parseable-operator:parseable-operator`;

export const operatorDeployment = `apiVersion: apps/v1
kind: Deployment
metadata:
  name: parseable-operator
  namespace: parseable-operator
spec:
  replicas: 1
  selector:
    matchLabels: {app: parseable-operator}
  template:
    metadata:
      labels: {app: parseable-operator}
    spec:
      serviceAccountName: parseable-operator
      containers:
        - name: controller
          image: registry.example.com/parseable/operator:0716906`;

export const helmTemplate = `parseable:
  deploymentMode: distributed

  store:
    type: s3-store
    secretName: parseable-env-secret

  enterprise:
    enabled: true
    image:
      repository: quay.io/parseablehq/parseable-enterprise
      tag: "v3.2.10"
      pullPolicy: IfNotPresent

  distributed:
    ingestor:
      replicas: 1
      env:
        RUST_LOG: warn
      resources:
        requests:
          cpu: 1
          memory: 512Mi
        limits:
          cpu: 2
          memory: 2Gi
      persistence:
        staging:
          enabled: true
          storageClass: <storage-class>
          accessMode: ReadWriteOnce
          size: 5Gi

    querier:
      replicas: 1
      env:
        RUST_LOG: warn
      resources:
        requests:
          cpu: 1
          memory: 512Mi
        limits:
          cpu: 2
          memory: 2Gi
      persistence:
        hotTier:
          enabled: true
          storageClass: <storage-class>
          accessMode: ReadWriteOnce
          size: 15Gi

    prism:
      replicas: 1
      env:
        RUST_LOG: warn
      resources:
        requests:
          cpu: 1
          memory: 512Mi
        limits:
          cpu: 2
          memory: 2Gi
      persistence:
        enabled: false
      cache:
        enabled: true
        storageClass: <storage-class>
        accessMode: ReadWriteOnce
        size: 5Gi`;

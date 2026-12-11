param(
    [string]$BackendDir = (Join-Path $PSScriptRoot '..\..\..\chilegol-backend'),
    [string]$JavaHome = $env:JAVA_HOME,
    [string]$DockerExe = 'docker',
    [string]$ContainerName = 'chilegol-eft-audit-20261211',
    [int]$DbPort = 55439,
    [int]$ApiPort = 8081
)
$ErrorActionPreference = 'Stop'
$contenedor = $ContainerName
if ($contenedor -notmatch '^chilegol-eft-[a-z0-9-]+$') { throw 'Usar un contenedor local chilegol-eft-*.' }
if (-not $JavaHome -or -not (Test-Path (Join-Path $JavaHome 'bin\java.exe'))) { throw 'Definir JAVA_HOME con el JDK 21.' }
$jar = Join-Path $BackendDir 'target\chilegol-0.0.1-SNAPSHOT.jar'
if (-not (Test-Path -LiteralPath $jar)) { throw 'Primero ejecutar mvnw.cmd verify en backend.' }
if (Get-NetTCPConnection -LocalPort $ApiPort -State Listen -ErrorAction SilentlyContinue) { throw "El puerto $ApiPort ya esta ocupado. No se reemplaza el servicio existente." }
& $DockerExe info --format '{{.ServerVersion}}'
if ($LASTEXITCODE -ne 0) { throw 'Inicia Docker Desktop.' }
$existentes = & $DockerExe ps -a --format '{{.Names}}'
$nueva = $contenedor -notin $existentes
if ($nueva) {
    $env:POSTGRES_PASSWORD = [guid]::NewGuid().ToString()
    & $DockerExe run -d --name $contenedor -p "127.0.0.1:${DbPort}:5432" -e POSTGRES_PASSWORD -e POSTGRES_DB=chilegol_eft postgres:16-alpine
    if ($LASTEXITCODE -ne 0) { throw 'No se pudo crear PostgreSQL local.' }
} else {
    & $DockerExe start $contenedor
    if ($LASTEXITCODE -ne 0) { throw 'No se pudo iniciar el contenedor local.' }
}
$config = & $DockerExe inspect --format '{{json .Config.Env}}' $contenedor | ConvertFrom-Json
$env:DB_PASSWORD = ($config | Where-Object { $_.StartsWith('POSTGRES_PASSWORD=') }).Substring(18)
$env:DB_URL = "jdbc:postgresql://127.0.0.1:${DbPort}/chilegol_eft"
$env:DB_USER = 'postgres'
$env:JWT_SECRET = [guid]::NewGuid().ToString() + [guid]::NewGuid().ToString()
$env:SPRING_JPA_HIBERNATE_DDL_AUTO = if ($nueva) { 'create' } else { 'validate' }
$env:SPRING_JPA_SHOW_SQL = 'false'
$raiz = Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
$tmp = Join-Path $raiz 'tmp'
New-Item -ItemType Directory -Force -Path $tmp | Out-Null
# Ejecutar una copia permite volver a compilar el JAR del repositorio en Windows.
$jarLocal = Join-Path $tmp "backend-$ApiPort.jar"
Copy-Item -LiteralPath $jar -Destination $jarLocal
$proceso = Start-Process -FilePath (Join-Path $JavaHome 'bin\java.exe') -ArgumentList '-jar', ('"' + $jarLocal + '"'), "--server.port=$ApiPort" -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $tmp "backend-$ApiPort.log") -RedirectStandardError (Join-Path $tmp "backend-$ApiPort-error.log")
Remove-Item Env:DB_PASSWORD,Env:JWT_SECRET -ErrorAction SilentlyContinue
$listo = $false
for ($i = 0; $i -lt 45; $i++) {
    try { Invoke-RestMethod "http://localhost:$ApiPort/api/v1/productos" -TimeoutSec 1 | Out-Null; $listo=$true; break } catch { Start-Sleep -Seconds 1 }
}
if (-not $listo) { throw 'Revisar tmp/backend-local.log. No se cargaron fixtures.' }
if ($nueva) {
    Get-Content (Join-Path $PSScriptRoot 'catalogo-local.sql') -Raw | & $DockerExe exec -i $contenedor psql -U postgres -d chilegol_eft -v ON_ERROR_STOP=1
    if ($LASTEXITCODE -ne 0) { throw 'Fallo la carga del catalogo ficticio.' }
}
$env:DOCKER_EXE = $DockerExe
$env:EFT_CONTAINER = $contenedor
& node (Join-Path $PSScriptRoot 'cargar-catalogo-local.mjs')
if ($LASTEXITCODE -ne 0) { throw 'No se pudo completar el catalogo local.' }
Write-Output "Backend local PID $($proceso.Id), http://localhost:$ApiPort. PostgreSQL local 127.0.0.1:$DbPort. No se utilizo Neon."

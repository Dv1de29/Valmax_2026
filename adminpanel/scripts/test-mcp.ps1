param(
    [string]$McpUrl = "http://localhost:3000/api/mcp",
    [string]$AdminEmail = "",
    [string]$AdminPassword = "",
    [switch]$KeepCreatedTask
)

$ErrorActionPreference = "Stop"

$headers = @{ "Content-Type" = "application/json" }
if ($AdminEmail -and $AdminPassword) {
    $headers["x-admin-email"] = $AdminEmail
    $headers["x-admin-password"] = $AdminPassword
}

function Invoke-Mcp {
    param(
        [int]$Id,
        [string]$Method,
        [hashtable]$Params = $null
    )
    $payload = @{
        jsonrpc = "2.0"
        id      = $Id
        method  = $Method
    }
    if ($null -ne $Params) {
        $payload["params"] = $Params
    }
    $body = $payload | ConvertTo-Json -Depth 10 -Compress
    return Invoke-RestMethod -Method Post -Uri $McpUrl -Headers $headers -Body $body
}

Write-Host "1) MCP initialize ($McpUrl)" -ForegroundColor Cyan
$init = Invoke-Mcp -Id 1 -Method "initialize" -Params @{
    protocolVersion = "2025-03-26"
    capabilities    = @{}
    clientInfo      = @{ name = "bpif-powershell-tester"; version = "1.0.0" }
}
Write-Host ("   Server: {0} v{1} (protocol {2})" -f $init.result.serverInfo.name, $init.result.serverInfo.version, $init.result.protocolVersion) -ForegroundColor Green

Write-Host "`n2) MCP tools/list" -ForegroundColor Cyan
$toolsResp = Invoke-Mcp -Id 2 -Method "tools/list"
foreach ($tool in $toolsResp.result.tools) {
    Write-Host ("   - {0}: {1}" -f $tool.name, $tool.description)
}

Write-Host "`n3) MCP tools/call -> create_task" -ForegroundColor Cyan
$createResp = Invoke-Mcp -Id 3 -Method "tools/call" -Params @{
    name      = "create_task"
    arguments = @{
        type            = "Snapshot Challenges"
        title           = "Mainstage Sunset Photo"
        description     = "Snap a photo of the mainstage lights at sunset."
        points          = 200
        minParticipants = 1
        maxParticipants = 1
        active          = $true
    }
}

if ($createResp.result.isError) {
    Write-Host "   Error from create_task:" -ForegroundColor Red
    Write-Host $createResp.result.content[0].text -ForegroundColor Red
    exit 1
}

$createdTask = $createResp.result.content[0].text | ConvertFrom-Json
Write-Host ("   Created task ID: {0} | Title: '{1}' | Type: {2} | Points: {3}" -f $createdTask.id, $createdTask.title, $createdTask.type, $createdTask.points) -ForegroundColor Green

Write-Host "`n4) MCP tools/call -> update_task (+50 bonus points)" -ForegroundColor Cyan
$updateResp = Invoke-Mcp -Id 4 -Method "tools/call" -Params @{
    name      = "update_task"
    arguments = @{
        taskId = $createdTask.id
        points = 250
    }
}
$updatedTask = $updateResp.result.content[0].text | ConvertFrom-Json
Write-Host ("   Updated task ID: {0} | Points now: {1}" -f $updatedTask.id, $updatedTask.points) -ForegroundColor Green

Write-Host "`n5) MCP tools/call -> list_tasks" -ForegroundColor Cyan
$listResp = Invoke-Mcp -Id 5 -Method "tools/call" -Params @{
    name      = "list_tasks"
    arguments = @{ includeInactive = $true }
}
$allTasks = @($listResp.result.content[0].text | ConvertFrom-Json)
Write-Host ("   Total tasks in backend DB: {0}" -f $allTasks.Count) -ForegroundColor Green
foreach ($t in $allTasks) {
    Write-Host ("   * [{0}] {1} ({2} pts, active={3}) - {4}" -f $t.type, $t.title, $t.points, $t.active, $t.id)
}

if (-not $KeepCreatedTask) {
    Write-Host "`n6) MCP tools/call -> delete_task (cleanup test task; pass -KeepCreatedTask to keep it)" -ForegroundColor Cyan
    $delResp = Invoke-Mcp -Id 6 -Method "tools/call" -Params @{
        name      = "delete_task"
        arguments = @{ taskId = $createdTask.id }
    }
    Write-Host ("   " + ($delResp.result.content[0].text -replace "\s+", " ")) -ForegroundColor Green
}

Write-Host "`nMCP end-to-end verification succeeded!" -ForegroundColor Cyan

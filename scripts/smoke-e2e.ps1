param(
  [string]$ExePath = (Join-Path (Split-Path -Parent $PSScriptRoot) "dist\win-unpacked\English Checks.exe")
)

$ErrorActionPreference = "Stop"
$previousConsoleInputEncoding = [Console]::InputEncoding
$previousConsoleOutputEncoding = [Console]::OutputEncoding
$previousPipeOutputEncoding = $OutputEncoding
[Console]::InputEncoding = [System.Text.Encoding]::UTF8
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8

function Assert-True {
  param([bool]$Condition, [string]$Message)
  if (-not $Condition) {
    throw "Smoke E2E failed: $Message"
  }
}

function Stop-EnglishChecksProcesses {
  Get-Process -Name "English Checks" -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
  Get-CimInstance Win32_Process -ErrorAction SilentlyContinue |
    Where-Object {
      $_.Name -in @("English Checks.exe", "electron.exe") -and
      $_.CommandLine -like "*English Checks*"
    } |
    ForEach-Object {
      Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue
    }
}

function Get-NodeRef {
  param($Node)
  if ($null -eq $Node) { return $null }
  if ($Node.PSObject.Properties["ref_id"] -and $Node.ref_id) { return [string]$Node.ref_id }
  if ($Node.PSObject.Properties["ref"] -and $Node.ref) { return [string]$Node.ref }
  return $null
}

function Find-RefByNames {
  param($Node, [string[]]$Candidates)
  if ($null -eq $Node) { return $null }
  $nodeRef = Get-NodeRef -Node $Node
  $nodeName = if ($Node.PSObject.Properties["name"] -and $null -ne $Node.name) { ([string]$Node.name).Trim() } else { "" }
  if ($nodeName -and ($Candidates -contains $nodeName) -and $nodeRef) {
    return $nodeRef
  }
  if ($Node.PSObject.Properties["children"] -and $Node.children) {
    foreach ($child in @($Node.children)) {
      $found = Find-RefByNames -Node $child -Candidates $Candidates
      if ($found) { return $found }
    }
  }
  return $null
}

function Get-InteractiveSummary {
  param($Node, [int]$Limit = 30)
  $items = [System.Collections.Generic.List[string]]::new()
  function Walk($Current) {
    if ($null -eq $Current -or $items.Count -ge $Limit) { return }
    $ref = Get-NodeRef -Node $Current
    $role = if ($Current.PSObject.Properties["role"]) { [string]$Current.role } else { "" }
    $name = if ($Current.PSObject.Properties["name"] -and $null -ne $Current.name) { ([string]$Current.name).Trim() } else { "" }
    if ($ref -or $name) {
      $items.Add("$role='$name' ($ref)")
    }
    if ($Current.PSObject.Properties["children"] -and $Current.children) {
      foreach ($child in @($Current.children)) {
        Walk $child
        if ($items.Count -ge $Limit) { break }
      }
    }
  }
  Walk $Node
  return ($items -join "; ")
}

function Invoke-AgentDesktopJson {
  param([string[]]$CliArgs)
  $raw = & agent-desktop @CliArgs 2>&1 | Out-String
  $lines = ($raw -split "`r?`n") | Where-Object { $_.Trim().StartsWith("{") }
  $jsonLine = $lines | Select-Object -Last 1
  if (-not $jsonLine) {
    throw "agent-desktop did not return JSON for: agent-desktop $($CliArgs -join ' ')`nRaw output:`n$raw"
  }
  return $jsonLine | ConvertFrom-Json
}

$lblPronunciationPt = "Pron$([char]0x00FA)ncia"
$lblReviewPt = "Revis$([char]0x00E3)o"
$lblOpenPomodoroPt = "Abrir configura$([char]0x00E7)$([char]0x00F5)es do Pomodoro"
$lblSettingsPt = "Configura$([char]0x00E7)$([char]0x00F5)es do Est$([char]0x00FA)dio"
$lblCloseSettingsPt = "Fechar janela de configura$([char]0x00E7)$([char]0x00F5)es"

function Get-MainWindowId {
  $res = Invoke-AgentDesktopJson -CliArgs @("list-windows", "--app", "English Checks.exe")
  if ($res.ok -ne $true -or -not $res.data) {
    return $null
  }
  $mainWin = @($res.data) | Where-Object { $_.title -eq "English Checks" } | Select-Object -First 1
  if ($mainWin -and $mainWin.id) {
    return [string]$mainWin.id
  }
  return $null
}

function Wait-RefByNames {
  param(
    [string]$WindowId,
    [string[]]$Candidates,
    [int]$MaxAttempts = 12
  )
  for ($i = 0; $i -lt $MaxAttempts; $i++) {
    $snap = Invoke-AgentDesktopJson -CliArgs @("snapshot", "-i", "--window-id", $WindowId)
    if ($snap.ok -eq $true -and $snap.data.complete -eq $true) {
      $found = Find-RefByNames -Node $snap.data.tree -Candidates $Candidates
      if ($found) {
        return $found
      }
    }
    Start-Sleep -Milliseconds 400
  }
  return $null
}

function Wait-ReadySnapshot {
  param([int]$MaxAttempts = 15)
  $lastSnap = $null
  $windowId = $null
  for ($i = 0; $i -lt $MaxAttempts; $i++) {
    $windowId = Get-MainWindowId
    if ($windowId) {
      $snap = Invoke-AgentDesktopJson -CliArgs @("snapshot", "-i", "--window-id", $windowId)
      $lastSnap = $snap
      if ($snap.ok -eq $true -and $snap.data.complete -eq $true) {
        $navRef = Find-RefByNames -Node $snap.data.tree -Candidates @($lblPronunciationPt, "Pronunciation Lab")
        if ($navRef) {
          return @{ WindowId = $windowId; Snapshot = $snap }
        }
      }
    }
    Start-Sleep -Milliseconds 600
  }
  $summary = if ($lastSnap -and $lastSnap.ok -eq $true) { Get-InteractiveSummary -Node $lastSnap.data.tree } else { "" }
  $diag = if ($lastSnap) { $lastSnap | ConvertTo-Json -Compress -Depth 4 } else { "<null>" }
  throw "Smoke E2E failed: Initial UIA snapshot incomplete after $MaxAttempts attempts. Nodes: [$summary] Last response: $diag"
}

Assert-True (Test-Path $ExePath) "Executable not found at '$ExePath'. Run 'npm run dist:dir' or 'npm run dist:win' first."
Assert-True ($null -ne (Get-Command agent-desktop -ErrorAction SilentlyContinue)) "'agent-desktop' CLI is not installed or not in PATH."

$resolvedExe = (Resolve-Path $ExePath).Path
Stop-EnglishChecksProcesses
Start-Sleep -Milliseconds 500
Remove-Item Env:ELECTRON_RUN_AS_NODE -ErrorAction SilentlyContinue

$previousAgentDesktopHome = $env:AGENT_DESKTOP_HOME
$agentDesktopHome = Join-Path $env:TEMP "english-checks-agent-desktop-$PID"
New-Item -ItemType Directory -Path $agentDesktopHome -Force | Out-Null
$env:AGENT_DESKTOP_HOME = $agentDesktopHome

$launchedPid = $null
$previousA11yEnv = $env:ENGLISH_CHECKS_A11Y
try {
  Write-Host "[1/4] Launching packaged app with ENGLISH_CHECKS_A11Y=1..."
  $env:ENGLISH_CHECKS_A11Y = "1"
  $proc = Start-Process -FilePath $resolvedExe -PassThru
  $launchedPid = $proc.Id
  Start-Sleep -Milliseconds 500
  Assert-True (-not $proc.HasExited) "Packaged app exited prematurely with code $($proc.ExitCode)."

  Write-Host "[2/4] Waiting for complete UIA snapshot..."
  $ready = Wait-ReadySnapshot
  $mainWindowId = $ready.WindowId
  $snap1 = $ready.Snapshot
  $tree = $snap1.data.tree

  $navTracks = Find-RefByNames -Node $tree -Candidates @("Trilhas", "Tracks")
  $navWriting = Find-RefByNames -Node $tree -Candidates @("Escrita", "Writing Check")
  $navReview = Find-RefByNames -Node $tree -Candidates @($lblReviewPt, "Review Deck")
  $navStats = Find-RefByNames -Node $tree -Candidates @("Progresso", "Progress & Stats")
  $pomodoroBtn = Find-RefByNames -Node $tree -Candidates @($lblOpenPomodoroPt, "Open Pomodoro settings")
  $settingsBtn = Find-RefByNames -Node $tree -Candidates @($lblSettingsPt, "Studio Settings")

  Assert-True ($null -ne $navTracks -and $null -ne $navWriting -and $null -ne $navReview -and $null -ne $navStats) "Main navigation buttons missing from UIA tree."
  Assert-True ($null -ne $pomodoroBtn) "Pomodoro modal trigger button missing from TitleBar."
  Assert-True ($null -ne $settingsBtn) "Settings button missing from TitleBar."

  Write-Host "[3/4] Opening & closing Pomodoro modal..."
  $clickPomodoro = Invoke-AgentDesktopJson -CliArgs @("click", $pomodoroBtn)
  Assert-True ($clickPomodoro.ok -eq $true) "Failed clicking Pomodoro button."
  $closePomodoro = Wait-RefByNames -WindowId $mainWindowId -Candidates @("Fechar painel do Pomodoro", "Close Pomodoro panel")
  Assert-True ($null -ne $closePomodoro) "Pomodoro modal did not open cleanly."
  $null = Invoke-AgentDesktopJson -CliArgs @("click", $closePomodoro)

  Write-Host "[4/4] Opening & closing Studio Settings modal..."
  $settingsRef = Wait-RefByNames -WindowId $mainWindowId -Candidates @($lblSettingsPt, "Studio Settings")
  Assert-True ($null -ne $settingsRef) "Settings button ref not found after closing Pomodoro."
  $clickSettings = Invoke-AgentDesktopJson -CliArgs @("click", $settingsRef)
  Assert-True ($clickSettings.ok -eq $true) "Failed clicking Settings button."
  $closeSettings = Wait-RefByNames -WindowId $mainWindowId -Candidates @($lblCloseSettingsPt, "Close settings dialog")
  Assert-True ($null -ne $closeSettings) "Settings modal did not open cleanly."
  $null = Invoke-AgentDesktopJson -CliArgs @("click", $closeSettings)

  Write-Host "Smoke E2E passed! All navigation, Pomodoro modal, and Settings modal checks succeeded."
} finally {
  Stop-EnglishChecksProcesses
  if ($launchedPid) {
    Stop-Process -Id $launchedPid -Force -ErrorAction SilentlyContinue
  }
  if ($null -ne $previousA11yEnv -and $previousA11yEnv -ne "") {
    $env:ENGLISH_CHECKS_A11Y = $previousA11yEnv
  } else {
    Remove-Item Env:ENGLISH_CHECKS_A11Y -ErrorAction SilentlyContinue
  }
  if ($null -ne $previousAgentDesktopHome -and $previousAgentDesktopHome -ne "") {
    $env:AGENT_DESKTOP_HOME = $previousAgentDesktopHome
  } else {
    Remove-Item Env:AGENT_DESKTOP_HOME -ErrorAction SilentlyContinue
  }
  Remove-Item -Path $agentDesktopHome -Recurse -Force -ErrorAction SilentlyContinue
  [Console]::InputEncoding = $previousConsoleInputEncoding
  [Console]::OutputEncoding = $previousConsoleOutputEncoding
  $OutputEncoding = $previousPipeOutputEncoding
}

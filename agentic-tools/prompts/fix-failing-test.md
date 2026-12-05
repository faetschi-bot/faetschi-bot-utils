instruction for a failing check:

```text
"repro on origin/main HEAD in clean env to check whether it's pre-existing"
```

In other words, run the failing test on unchanged code to help determine whether your change caused it. The same kind of comparison can be used during the refactor: it establishes a frozen baseline and checkes failures against it during integration
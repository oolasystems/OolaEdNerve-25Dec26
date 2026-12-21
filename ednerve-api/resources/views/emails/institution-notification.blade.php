<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{{ $subjectLine }}</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f6f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1e293b;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f6f9;padding:28px 16px;">
        <tr>
            <td align="center">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background-color:#ffffff;border:1px solid #e2e8f0;border-radius:6px;overflow:hidden;">
                    <tr>
                        <td style="background-color:#0f2744;padding:20px 24px;color:#ffffff;">
                            <div style="font-size:12px;letter-spacing:0.06em;text-transform:uppercase;color:#93c5fd;">
                                {{ $institutionName }}{{ $institutionCode ? ' · ' . $institutionCode : '' }}
                            </div>
                            <div style="font-size:18px;font-weight:600;margin-top:6px;">
                                {{ $titleText }}
                            </div>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding:24px;font-size:15px;line-height:1.6;color:#334155;">
                            <p style="margin:0 0 16px 0;white-space:pre-line;">{{ $bodyText }}</p>

                            @if(!empty($actionUrl))
                                <p style="margin:24px 0 8px 0;">
                                    <a href="{{ $actionUrl }}" style="display:inline-block;padding:10px 18px;background-color:#0d9488;color:#ffffff;text-decoration:none;border-radius:4px;font-size:14px;font-weight:600;">
                                        {{ $actionLabel ?: 'Open in OolaEdNerve' }}
                                    </a>
                                </p>
                            @endif
                        </td>
                    </tr>
                    <tr>
                        <td style="padding:16px 24px;background-color:#f8fafc;border-top:1px solid #e2e8f0;font-size:12px;line-height:1.5;color:#64748b;">
                            <div>This automated notification was sent by <strong>{{ $institutionName }}</strong> via OolaEdNerve.</div>
                            @if(!empty($institutionEmail) || !empty($institutionWebsite))
                                <div style="margin-top:4px;">
                                    @if(!empty($institutionEmail)) Contact: {{ $institutionEmail }} @endif
                                    @if(!empty($institutionEmail) && !empty($institutionWebsite)) · @endif
                                    @if(!empty($institutionWebsite)) {{ $institutionWebsite }} @endif
                                </div>
                            @endif
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>

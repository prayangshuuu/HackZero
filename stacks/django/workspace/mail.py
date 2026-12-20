import os
from smtplib import SMTPException

from django.core.exceptions import ValidationError
from django.core.mail import EmailMessage, get_connection
from django.core.validators import validate_email


def delivery_config():
    config = {
        "host": os.environ.get("DJANGO_SMTP_HOST"),
        "username": os.environ.get("DJANGO_SMTP_USER"),
        "password": os.environ.get("DJANGO_SMTP_PASSWORD"),
        "sender": os.environ.get("DJANGO_SMTP_FROM"),
        "recipient": os.environ.get("DJANGO_SMTP_TO"),
    }
    if not all(config.values()):
        return None
    try:
        validate_email(config["sender"])
        validate_email(config["recipient"])
    except ValidationError:
        return None
    return config


def send_test_email(config, message):
    try:
        connection = get_connection(
            backend="django.core.mail.backends.smtp.EmailBackend",
            host=config["host"],
            port=465,
            username=config["username"],
            password=config["password"],
            use_ssl=True,
            timeout=8,
        )
        return (
            EmailMessage(
                subject="HackZero workspace test",
                body=message,
                from_email=config["sender"],
                to=[config["recipient"]],
                connection=connection,
            ).send()
            == 1
        )
    except (OSError, SMTPException):
        return False
